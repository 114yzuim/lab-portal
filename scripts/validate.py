"""檢查 data/*.json 的格式與必填欄位。

本機執行：python scripts/validate.py
GitHub 上每個 PR 也會自動跑這支檢查，失敗時會列出要修的地方。
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

LINK_KINDS = {"demo", "github", "slides", "video", "report", "poster", "website"}
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

errors: list[str] = []


def err(where: str, message: str) -> None:
    errors.append(f"{where}: {message}")


def load(name: str):
    path = DATA / name
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        err(name, "找不到檔案")
    except json.JSONDecodeError as exc:
        err(name, f"JSON 格式錯誤（第 {exc.lineno} 行第 {exc.colno} 欄）：{exc.msg}。常見原因是少了逗號，或最後一筆後面多了逗號")
    return None


def check_url(where: str, value: str) -> None:
    if not isinstance(value, str) or not value:
        err(where, "連結不能是空的；沒有連結就把這個欄位刪掉")
        return
    parsed = urlparse(value)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        err(where, f"連結必須是 http:// 或 https:// 開頭的完整網址：{value}")


def check_image(where: str, value) -> None:
    if not value:
        return
    if not isinstance(value, str):
        err(where, "必須是字串")
        return
    if value.startswith(("http://", "https://")):
        return
    if not value.startswith("images/"):
        err(where, f"圖片請放在 images/ 資料夾，寫成 images/檔名：{value}")
        return
    if not (ROOT / value).is_file():
        err(where, f"找不到圖片檔 {value}，請確認檔案有一起上傳、大小寫一致")
        return
    size_kb = (ROOT / value).stat().st_size / 1024
    if size_kb > 1024:
        err(where, f"{value} 有 {size_kb:.0f} KB，請壓到 1 MB 以內（建議 300 KB）")


def check_links(where: str, links) -> None:
    if links is None:
        return
    if not isinstance(links, dict):
        err(where, "links 必須是 { \"種類\": \"網址\" } 的格式")
        return
    for kind, url in links.items():
        if kind not in LINK_KINDS:
            err(f"{where}.{kind}", f"不支援的連結種類，可用：{', '.join(sorted(LINK_KINDS))}")
        check_url(f"{where}.{kind}", url)


def require_str(where: str, item: dict, key: str) -> None:
    value = item.get(key)
    if not isinstance(value, str) or not value.strip():
        err(where, f"缺少必填欄位 {key}")


def check_site(site) -> None:
    if not isinstance(site, dict):
        err("site.json", "最外層必須是 { }")
        return
    require_str("site.json", site, "labName")
    if not isinstance(site.get("about", []), list):
        err("site.json.about", "必須是字串陣列")


def check_projects(projects) -> None:
    if not isinstance(projects, list):
        err("projects.json", "最外層必須是 [ ]")
        return
    titles: set[str] = set()
    for i, p in enumerate(projects):
        where = f"projects.json 第 {i + 1} 筆"
        if not isinstance(p, dict):
            err(where, "每一筆必須是 { }")
            continue
        title = p.get("title", "")
        if isinstance(title, str) and title:
            where = f"projects.json「{title}」"
        for key in ("title", "category", "summary"):
            require_str(where, p, key)
        year = p.get("year")
        if not isinstance(year, int) or not 2000 <= year <= 2100:
            err(where, "year 必須是西元年份數字，例如 2026（不要加引號）")
        if title in titles:
            err(where, "作品標題重複")
        titles.add(title)
        team = p.get("team", [])
        if not isinstance(team, list) or not all(isinstance(t, str) for t in team):
            err(where, "team 必須是字串陣列，例如 [\"王小明\", \"陳小華\"]")
        tags = p.get("tags", [])
        if not isinstance(tags, list) or not all(isinstance(t, str) for t in tags):
            err(where, "tags 必須是字串陣列")
        summary = p.get("summary", "")
        if isinstance(summary, str) and len(summary) > 200:
            err(where, f"summary 有 {len(summary)} 字，請精簡到 200 字以內")
        check_image(f"{where}.image", p.get("image"))
        check_links(f"{where}.links", p.get("links"))


def check_news(news) -> None:
    if not isinstance(news, list):
        err("news.json", "最外層必須是 [ ]")
        return
    for i, n in enumerate(news):
        where = f"news.json 第 {i + 1} 筆"
        if not isinstance(n, dict):
            err(where, "每一筆必須是 { }")
            continue
        if not isinstance(n.get("date"), str) or not DATE_RE.match(n["date"]):
            err(where, "date 必須是 YYYY-MM-DD，例如 2026-12-09")
        require_str(where, n, "text")
        if "link" in n:
            check_url(f"{where}.link", n["link"])


def check_members(members) -> None:
    if not isinstance(members, list):
        err("members.json", "最外層必須是 [ ]")
        return
    for i, m in enumerate(members):
        where = f"members.json 第 {i + 1} 筆"
        if not isinstance(m, dict):
            err(where, "每一筆必須是 { }")
            continue
        require_str(where, m, "name")
        check_image(f"{where}.photo", m.get("photo"))
        check_links(f"{where}.links", m.get("links"))


def main() -> int:
    checks = {
        "site.json": check_site,
        "projects.json": check_projects,
        "news.json": check_news,
        "members.json": check_members,
    }
    for name, check in checks.items():
        data = load(name)
        if data is not None:  # 讀不到或 JSON 壞掉時已經回報過，不再追加誤導的錯誤
            check(data)

    if errors:
        print(f"發現 {len(errors)} 個問題：\n")
        for e in errors:
            print(f"  ✗ {e}")
        return 1
    print("✓ 所有內容檔檢查通過")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
