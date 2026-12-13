// 竹科實中官網 奶龍風重製（非官方）— Vercel serverless
// 學校官網是 WordPress，REST API 被關掉（no_rest_api_sorry），只能抓 HTML 再壓成 ischool 形狀給前端用
import * as W from '../lib/nehs.js';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) nehs-naiwa-mirror';
const HOST = 'www.nehs.hc.edu.tw';

// 分類清單快取：lambda 實例記憶體 30 分鐘，過期先回舊的再背景更新
const FEED = new Map();               // cat -> { t, list }
const FEED_TTL = 30 * 60 * 1000;
function warm(cat) {
  const p = W.all(cat).then(list => { FEED.set(cat, { t: Date.now(), list }); return list; });
  p.catch(() => {});
  return p;
}
async function feed(cat) {
  const c = FEED.get(cat);
  if (c && Date.now() - c.t < FEED_TTL) return c.list;
  if (c) { warm(cat).catch(() => {}); return c.list; }
  return warm(cat);
}

const rows = list => list.map(x => ({
  newsId: x.id, top: 0, time: x.time, attr: x.tag, attr_name: x.tag,
  title: x.title, title_hint: x.title, unit: x.unit, unit_name: x.unitName,
  name: x.unitName, clicks: 0, content_type: 'content', content: '',
}));

export default async function handler(req, res) {
  const u = new URL(req.url, 'http://x');
  const q = u.searchParams;
  const route = u.pathname.replace(/^\/api\//, '');
  const int = (k, d, max) => { const n = parseInt(q.get(k) ?? d, 10); return isNaN(n) ? d : Math.max(0, Math.min(n, max)); };
  const send = (r, ttl, type, swr) => {
    const cc = `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=${swr || 86400}`;
    res.setHeader('content-type', type || 'application/json; charset=utf-8');
    res.setHeader('cache-control', cc);
    res.setHeader('vercel-cdn-cache-control', r.ok === false ? 'no-store' : cc);
    if (r.ok === false) res.setHeader('cache-control', 'no-store');
    res.status(r.ok === false ? 502 : 200).send(r.body);
  };
  try {
    if (route === 'news') {
      const uid = q.get('uid');
      if (!W.CATS[uid]) return res.status(400).send('bad uid');
      const field = ['time', 'title', 'issuer', 'clicks', 'unit', 'attr'].includes(q.get('field')) ? q.get('field') : 'time';
      const order = q.get('order') === 'ASC' ? 'ASC' : 'DESC';
      const pageNum = int('pageNum', 0, 10000), maxRows = int('maxRows', 42, 100);
      const flock = q.get('flock') || '';
      const um = flock.match(/unit_([^-\s]+)/), am = flock.match(/attr_([^-\s]+)/);
      let list = rows(await feed(uid));
      if (um) list = list.filter(x => x.unit === um[1]);
      if (am) list = list.filter(x => x.attr === am[1]);
      list.sort((a, b) => String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'zh-Hant'));
      if (order === 'DESC') list.reverse();
      const total = list.length;
      const out = [{ pageNum, maxRows, totalRows: total, totalPages: Math.ceil(total / maxRows) },
        ...list.slice(pageNum * maxRows, (pageNum + 1) * maxRows)];
      return send({ ok: true, body: JSON.stringify(out) }, 900, 'application/json; charset=utf-8', 86400);
    }
    if (route === 'nindex') {
      const uid = q.get('uid');
      if (!W.CATS[uid]) return res.status(400).send('bad uid');
      const list = await feed(uid);
      const compact = list.map(x => [String(x.id), x.time, x.title, '', x.unitName, 0, 0, '', String(x.unit), x.tag, x.unitName, x.tag]);
      return send({ ok: true, body: JSON.stringify({ total: compact.length, rows: compact }) }, 7200, 'application/json; charset=utf-8', 604800);
    }
    if (route === 'show') {
      const nid = int('nid', 0, 100000000);
      if (!nid) return res.status(400).send('bad nid');
      const p = await W.post(nid);
      const content = p.content.replace(/(src|href)="(?!https?:|data:|mailto:|tel:|#|javascript:)([^"]*)"/g,
        (_, a, path) => `${a}="${new URL(path, 'https://' + HOST + '/?p=' + nid).href}"`);
      const files = [...content.matchAll(/href="(https:\/\/www\.nehs\.hc\.edu\.tw\/wp-content\/uploads\/[^"]+\.(?:pdf|docx?|xlsx?|pptx?|zip))"/gi)]
        .map(m => ({ name: decodeURIComponent(m[1].split('/').pop()), size: 0, url: m[1] }));
      const unit = (p.cats[0] || {}).name || '';
      return send({ ok: true, body: JSON.stringify({ nid, title: p.title, unit, person: (p.tags || []).join('、'), time: p.time, files, content }) }, 3600, 'application/json; charset=utf-8', 604800);
    }
    if (route === 'carousel') {
      const imgs = [1, 2, 3, 4].map(n => `https://${HOST}/wp-content/uploads/sites/40/2021/08/banners0${n}.jpg`);
      return send({ ok: true, body: JSON.stringify([{ playinterval: 5000 }, ...imgs.map(x => ({ image: x }))]) }, 21600, 'application/json; charset=utf-8', 604800);
    }
    if (route === 'file') {
      // 站內圖片代理（WordPress 上傳目錄）
      let t;
      try { t = new URL(q.get('u') || ''); } catch { return res.status(400).send('bad url'); }
      if (t.protocol !== 'https:' || t.hostname !== HOST || !/^\/wp-content\/uploads\//.test(t.pathname)) return res.status(400).send('bad url');
      const r = await fetch(t.href, { headers: { 'User-Agent': UA, Referer: `https://${HOST}/` } });
      const type = r.headers.get('content-type') || 'application/octet-stream';
      if (!r.ok || !/^(application\/pdf|image\/)/.test(type)) return res.status(415).send('not previewable');
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 6 * 1024 * 1024) return res.status(413).send('too large');
      res.setHeader('content-type', type);
      res.setHeader('content-disposition', 'inline');
      res.setHeader('cache-control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
      return res.status(200).send(buf);
    }
    res.status(404).send('Not found');
  } catch (e) {
    res.status(502).send('upstream error');
  }
}

// 公告訊息有 67 頁，放寬執行時間
export const config = { maxDuration: 60 };
