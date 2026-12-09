# 實驗室作品集網站

純靜態網站：版面在 `index.html` 和 `assets/`，所有內容都在 `data/` 的四個 JSON 檔。
新增或修改內容只要改 JSON，不需要寫程式。部署在 Railway，用 Caddy 提供檔案。

```
data/site.json      實驗室名稱、簡介、教授資訊、招生訊息、草稿開關
data/projects.json  作品
data/news.json      最新消息
data/members.json   成員
images/             作品縮圖與成員照片
```

網站：https://lab-portal-production.up.railway.app

## 怎麼把作品放上來（不用裝任何軟體）

全部在 GitHub 網頁上就能完成：

1. **上傳縮圖**：進到 `images/` 資料夾 → 右上「Add file」→「Upload files」，拖進圖片。
   GitHub 會提示你先 fork，照著按就好；最後選「Create a new branch… and start a pull request」。
2. **加作品資料**：打開 `data/projects.json` → 點右上的鉛筆圖示編輯 → 照下面的格式加一筆
   → 「Commit changes…」→「Propose changes」→「Create pull request」。
3. PR 開出來後會自動檢查格式。看到紅色 ✗ 就點進去看哪裡要修；綠色 ✓ 就等管理員合併。
4. 合併到 `main` 之後，Railway 會自動重新部署，一兩分鐘後網站就會更新。

會用 git 的同學，照一般流程 fork → 改 → 發 PR 即可。送出前可以先在本機跑 `python scripts/validate.py` 檢查。

## 新增作品

在 `data/projects.json` 的陣列裡加一筆：

```json
{
  "title": "作品名稱",
  "year": 2026,
  "category": "金融科技",
  "partner": "合作單位（沒有就整行刪掉）",
  "team": ["成員一", "成員二"],
  "summary": "一到兩句話說明這個作品解決什麼問題。",
  "tags": ["Python", "LLM"],
  "award": "得獎名稱（沒有就整行刪掉）",
  "image": "images/your-project.jpg",
  "links": {
    "demo": "https://...",
    "github": "https://...",
    "slides": "https://...",
    "video": "https://..."
  },
  "order": 1
}
```

- `category` 會自動變成上方的篩選按鈕，請沿用已有的類別名稱，避免同義詞變成兩顆按鈕。
- `links` 可用的種類：`demo`、`github`、`slides`、`video`、`report`、`poster`、`website`。沒有連結就留 `{}`。
- `image` 留空會自動用作品名稱第一個字產生色塊。
- 排序：年份新的在前，同年份依 `order` 由小到大。
- 暫時不想顯示的作品加 `"hidden": true`。
- 注意逗號：每筆之間要有逗號，最後一筆後面不能有逗號。改完可以貼到 https://jsonlint.com 檢查。

**涉及合作廠商或客戶的作品**（例如保經專案）：只放截圖、說明、展示影片，
不要連到正式系統，截圖裡不能出現客戶資料。公開前先跟合作單位確認可以放。

## 新增消息、成員

`data/news.json`：`{ "date": "2026-12-09", "text": "內容", "link": "https://...（可省略）" }`

`data/members.json`：`{ "name": "", "group": "碩士班", "role": "", "interests": "", "photo": "", "links": {} }`
`group` 相同的成員會排在同一區，例如「碩士班」、「大學部」、「校友」。

## 本機預覽

```powershell
python -m http.server 8080
```

然後開 http://localhost:8080 。直接雙擊 `index.html` 會讀不到 JSON。

## 部署（Railway）

Railway 的 `lab-portal` 服務連著這個 repo 的 `main` 分支，合併 PR 或 push 到 `main` 就會自動部署，不需要手動操作。
只改 `.github/`、`scripts/`、README 這類不影響網站的檔案也會觸發一次部署，無妨。

## 管理員須知

- 合併前看一下 PR 的截圖有沒有客戶資料或機密，合作廠商的作品要確認對方同意公開。
- 格式檢查（GitHub Actions）沒過的 PR 不要合併。

## 正式公開前

1. `data/site.json` 把 `"draft"` 改成 `false`（拿掉黃色草稿橫幅）。
2. `index.html` 刪掉 `<meta name="robots" content="noindex, nofollow">` 那一行，讓搜尋引擎可以收錄。
3. 把所有 `〔…〕` 佔位文字換成真實內容，刪掉範例作品。
