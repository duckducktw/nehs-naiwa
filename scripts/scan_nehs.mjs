// 掃全站分類 → 產生 lib/units.js / lib/attrs.js（單位、類別下拉清單）
import * as W from '../lib/nehs.js';
import fs from 'node:fs';

const units = {}, attrs = {}, counts = {};
for (const cat of Object.keys(W.CATS)) {
  const items = await W.all(cat);
  counts[cat] = items.length;
  const u = new Map(), a = new Map();
  for (const it of items) {
    u.set(it.unit, (u.get(it.unit) || 0) + 1);
    if (it.unitName) u.set(it.unit, u.get(it.unit) || 0) || u.set(it.unit, 1);
    if (it.tag) a.set(it.tag, (a.get(it.tag) || 0) + 1);
  }
  const names = new Map();
  for (const it of items) if (!names.has(it.unit)) names.set(it.unit, it.unitName);
  units[cat] = [['-1', '全部'], ...[...u.entries()].filter(([id]) => id && id !== '0').sort((x, y) => y[1] - x[1]).map(([id]) => [id, names.get(id) || ('單位 ' + id)])];
  attrs[cat] = [['-1', '全部'], ...[...a.entries()].sort((x, y) => y[1] - x[1]).slice(0, 30).map(([t]) => [t, t])];
  console.log('cat', cat, W.CATS[cat], 'posts', items.length, 'units', units[cat].length, 'attrs', attrs[cat].length);
}
fs.writeFileSync('lib/units.js', 'export default ' + JSON.stringify(units) + ';\n');
fs.writeFileSync('lib/attrs.js', 'export default ' + JSON.stringify(attrs) + ';\n');
fs.writeFileSync('/tmp/nehs_counts.json', JSON.stringify(counts));
console.log('counts', counts);
