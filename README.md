# 新竹高商官網 · 奶龍雷霆重製（非官方）

> 此網頁非官方，純玩梗，所有內容請以[學校官網](https://www.hccvs.hc.edu.tw/home)爲準，本平臺不負任何責任。

外觀致敬「奶龍大學」，功能對應新竹高商官網：選單、快速入口、單位、焦點專區、公告（9 個分類／模糊搜尋／單位／類別／排序／分頁）。資料即時接學校 ischool 公開 API。

## 結構
- `public/index.html`：前端（由 `scripts/build_page.py` 產生）
- `api/[route].js`：Vercel serverless 代理（官方 API 無 CORS）
  - `/api/news` 公告、`/api/carousel` 輪播（`/api/tab` 保留未用：附中沒有 site_news_tab widget）
  - `/api/show?nid=` 公告內文（擷取 `show.php` 的標題／發佈資訊／附件／內文，前端站內原生顯示）
- `lib/units.js` / `lib/attrs.js`：各公告分類的單位與類別清單
- `/api/nindex?uid=` 全量搜尋索引（一次 3000 筆抓齊、實例快取 30 分鐘、CDN 2 小時）
- `/api/file?u=` 圖片代理（學校回 `Cross-Origin-Resource-Policy: same-site`，直連會被瀏覽器擋）

## 本機
```bash
node scripts/dev.mjs          # http://127.0.0.1:8787
python3 scripts/e2e_search.py http://127.0.0.1:8787   # Playwright 驗收（搜尋＋切分類）
```

頁面開放收錄並標明非官方。奶龍圖片版權屬原作者，僅供玩梗。
