// 竹科實中官網是 WordPress（REST API 被關掉：no_rest_api_sorry），只能抓 HTML
const ROOT = 'https://www.nehs.hc.edu.tw/';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) nehs-naiwa-mirror';

// 主分類（uid 由前端 tabs 帶進來，就是 WP 的 cat id 字串）
export const CATS = {
  '8': '公告訊息',
  '4': '榮譽榜',
  '6': '學生活動',
  '5': '招生資訊',
  '1': '校務行政',
  '7': '教師相關',
};

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: ROOT } });
  if (!r.ok) throw new Error('upstream ' + r.status);
  return r.text();
}

const de = s => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&mdash;/g, '—');

const strip = s => de(String(s || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

// 列表頁：一頁 20 篇，同時回總頁數
export async function listPage(cat, page = 1) {
  const html = await get(page > 1 ? `${ROOT}?cat=${cat}&paged=${page}` : `${ROOT}?cat=${cat}`);
  const items = [];
  const re = /<article id="post-(\d+)"[\s\S]*?<h2 class="blog-entry-title entry-title"[^>]*><a href="([^"]+)"[^>]*>([\s\S]*?)<\/a><\/h2>([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(html))) {
    const id = m[1], body = m[4];
    const rawTitle = m[3];
    const tag = strip((rawTitle.match(/<strong[^>]*>([\s\S]*?)<\/strong>/) || [, ''])[1]).replace(/^\[|\]$/g, '');
    const title = strip(rawTitle);
    const time = (body.match(/datetime="(\d{4}-\d{2}-\d{2})T/) || [, ''])[1].replace(/-/g, '/');
    const cats = [...body.matchAll(/<a href="[^"]*\?cat=(\d+)" rel="category">([^<]*)<\/a>/g)]
      .map(c => ({ id: c[1], name: strip(c[2]) }));
    const unit = cats.find(c => c.id !== String(cat)) || cats[0] || { id: '0', name: CATS[cat] || '' };
    items.push({ id: +id, title, tag, time, unit: unit.id, unitName: unit.name, cats });
  }
  const last = [...html.matchAll(/paged=(\d+)/g)].map(x => +x[1]);
  return { items, pages: last.length ? Math.max(...last) : 1 };
}

// 內文頁
export async function post(id) {
  const html = await get(`${ROOT}?p=${id}`);
  const title = strip((html.match(/<h1 class="entry-title"[^>]*>([\s\S]*?)<\/h1>/) || html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]).replace(/\s*[–-]\s*國立新竹科學園區實驗高級中等學校\s*$/, '');
  const time = (html.match(/datetime="(\d{4}-\d{2}-\d{2}T[\d:]+)/) || [, ''])[1].replace(/-/g, '/').replace('T', ' ').slice(0, 19);
  const cats = [...html.matchAll(/<a href="[^"]*\?cat=(\d+)" rel="category">([^<]*)<\/a>/g)].map(c => ({ id: c[1], name: strip(c[2]) }));
  const tags = [...html.matchAll(/<a href="[^"]*(?:\?tag=|&amp;tag=)[^"]*"[^>]*rel="tag"[^>]*>([^<]*)<\/a>/g)].map(t => strip(t[1]));
  const start = html.search(/<div class="entry-content[^"]*"[^>]*>/);
  let content = '';
  if (start >= 0) {
    const from = html.indexOf('>', start) + 1;
    const stop = html.indexOf('</article>', from);
    content = html.slice(from, stop > from ? stop : undefined)
      .replace(/<div class="entry-content[\s\S]*$/, '')
      .replace(/<a[^>]*class="[^"]*more-link[^"]*"[\s\S]*$/i, '');
  }
  return { nid: +id, title, time, unit: (cats[0] || {}).name || '', tags, cats, content: content.trim() };
}

// 全部列出（含分頁），併發 6 路
export async function all(cat) {
  const first = await listPage(cat, 1);
  const pages = Math.min(first.pages, 120);
  const out = [...first.items];
  const todo = [];
  for (let i = 2; i <= pages; i++) todo.push(i);
  while (todo.length) {
    const got = await Promise.all(todo.splice(0, 6).map(n => listPage(cat, n).catch(() => null)));
    for (const g of got) if (g) out.push(...g.items);
  }
  const seen = new Set();
  return out.filter(x => (seen.has(x.id) ? false : (seen.add(x.id), true)));
}
