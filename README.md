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

```powershell
railway up --service lab-portal --detach
```

## 正式公開前

1. `data/site.json` 把 `"draft"` 改成 `false`（拿掉黃色草稿橫幅）。
2. `index.html` 刪掉 `<meta name="robots" content="noindex, nofollow">` 那一行，讓搜尋引擎可以收錄。
3. 把所有 `〔…〕` 佔位文字換成真實內容，刪掉範例作品。
