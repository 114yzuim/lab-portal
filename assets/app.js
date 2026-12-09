// 網站內容全部來自 data/*.json，這個檔案只負責把資料畫成頁面。
// 新增作品、消息、成員請改 data/ 底下的 JSON，不需要動這裡。

const $ = (sel, root = document) => root.querySelector(sel);

/** 建立元素。文字一律用 textContent 放入，不吃 HTML，避免資料裡的字串被當成程式碼。 */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === "") continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** 只接受 http(s) 連結與站內相對路徑；其他（javascript: 等）一律丟掉。 */
function safeUrl(value) {
  if (!value || typeof value !== "string") return null;
  try {
    const url = new URL(value, location.href);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

async function loadJSON(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} 讀取失敗（HTTP ${res.status}）`);
  try {
    return await res.json();
  } catch (err) {
    throw new Error(`${path} 不是合法的 JSON：${err.message}`);
  }
}

const LINK_LABELS = {
  demo: "Demo",
  github: "GitHub",
  slides: "簡報",
  video: "影片",
  report: "報告",
  poster: "海報",
  website: "網站",
};

function hueOf(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) % 360;
  return h;
}

/** 取第一個文字或數字當頭像／縮圖字，跳過「〔」之類的標點。 */
function initialOf(text) {
  const match = String(text || "").match(/[\p{L}\p{N}]/u);
  return match ? match[0].toUpperCase() : "?";
}

function avatar(name, photo, size = "") {
  const src = safeUrl(photo);
  const cls = `avatar${size ? ` avatar--${size}` : ""}`;
  if (src) return el("img", { class: cls, src, alt: `${name} 的照片`, loading: "lazy" });
  return el("div", { class: cls, style: `--h:${hueOf(name || "")}`, "aria-hidden": "true" }, initialOf(name));
}

function formatDate(value) {
  return String(value || "").replaceAll("-", "/");
}

/* ---------- 站台基本資訊 ---------- */

function renderSite(site) {
  if (site.draft) $("#draft-banner").hidden = false;

  const school = [site.school, site.department].filter(Boolean).join(" ");
  const binds = {
    labName: site.labName,
    labNameEn: site.labNameEn,
    tagline: site.tagline || site.labName,
    school,
  };
  for (const node of document.querySelectorAll("[data-bind]")) {
    const value = binds[node.dataset.bind];
    if (value) node.textContent = value;
    else if (node.dataset.bind !== "tagline") node.hidden = true;
  }
  document.title = [site.labName, school].filter(Boolean).join("｜") || "實驗室作品集";

  $("#about-text").replaceChildren(...(site.about || []).map((p) => el("p", {}, p)));

  const prof = site.professor;
  if (prof && prof.name) {
    $("#prof-card").hidden = false;
    $("#prof-avatar").replaceWith(avatar(prof.name, prof.photo, "lg"));
    $("#prof-name").textContent = prof.name;
    $("#prof-title").textContent = prof.title || "";
    const contact = [];
    if (prof.email) contact.push(el("a", { href: `mailto:${prof.email}` }, prof.email));
    const homepage = safeUrl(prof.homepage);
    if (homepage) contact.push(el("a", { href: homepage, target: "_blank", rel: "noopener" }, "個人頁面"));
    $("#prof-contact").replaceChildren(...contact.flatMap((c, i) => (i ? [" · ", c] : [c])));
  }

  if (site.recruit) {
    $("#recruit").hidden = false;
    $("#recruit").textContent = site.recruit;
  }

  const year = new Date().getFullYear();
  $("#footer-text").textContent = `© ${year} ${[site.labName, school].filter(Boolean).join("｜")}`;
}

/* ---------- 作品 ---------- */

function projectThumb(project) {
  const src = safeUrl(project.image);
  if (src) {
    return el("img", { class: "thumb", src, alt: `${project.title} 截圖`, loading: "lazy" });
  }
  return el(
    "div",
    { class: "thumb thumb--placeholder", style: `--h:${hueOf(project.title || "")}`, "aria-hidden": "true" },
    el("span", {}, initialOf(project.title))
  );
}

function projectCard(project) {
  const links = Object.entries(project.links || {})
    .map(([kind, url]) => {
      const href = safeUrl(url);
      return href ? el("a", { class: "link-btn", href, target: "_blank", rel: "noopener" }, LINK_LABELS[kind] || kind) : null;
    })
    .filter(Boolean);

  const team = Array.isArray(project.team) && project.team.length ? project.team.join("、") : null;
  const tags = Array.isArray(project.tags) && project.tags.length ? project.tags : null;

  return el(
    "article",
    { class: "card" },
    el("div", { class: "card__media" }, projectThumb(project), project.award ? el("span", { class: "award" }, project.award) : null),
    el(
      "div",
      { class: "card__body" },
      el(
        "div",
        { class: "card__meta" },
        project.year ? el("span", { class: "year" }, String(project.year)) : null,
        project.category ? el("span", { class: "tag" }, project.category) : null,
        project.partner ? el("span", { class: "partner" }, `合作：${project.partner}`) : null
      ),
      el("h3", { class: "card__title" }, project.title),
      team ? el("p", { class: "card__team" }, team) : null,
      el("p", { class: "card__summary" }, project.summary || ""),
      tags ? el("ul", { class: "tags", "aria-label": "技術" }, tags.map((t) => el("li", {}, t))) : null,
      links.length ? el("div", { class: "card__links" }, links) : el("p", { class: "card__pending" }, "連結準備中")
    )
  );
}

function renderProjects(projects) {
  const grid = $("#project-grid");
  const filters = $("#project-filters");
  const visible = projects.filter((p) => !p.hidden);
  const sorted = [...visible].sort((a, b) => (b.year || 0) - (a.year || 0) || (a.order ?? 99) - (b.order ?? 99));
  const categories = [...new Set(sorted.map((p) => p.category).filter(Boolean))];
  const ALL = "全部";
  let active = ALL;

  const draw = () => {
    const shown = sorted.filter((p) => active === ALL || p.category === active);
    grid.replaceChildren(...shown.map(projectCard));
    for (const btn of filters.children) btn.setAttribute("aria-pressed", String(btn.dataset.cat === active));
  };

  filters.replaceChildren(
    ...[ALL, ...categories].map((cat) => {
      const btn = el("button", { type: "button", class: "chip", "data-cat": cat }, cat);
      btn.addEventListener("click", () => {
        active = cat;
        draw();
      });
      return btn;
    })
  );
  filters.hidden = categories.length < 2;
  draw();
  $("#stat-projects").textContent = String(visible.length);
}

/* ---------- 最新消息 ---------- */

function renderNews(news) {
  const items = [...news].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  $("#news-list").replaceChildren(
    ...items.map((item) => {
      const href = safeUrl(item.link);
      return el(
        "li",
        {},
        el("time", { datetime: item.date }, formatDate(item.date)),
        el("p", {}, item.text, href ? [" ", el("a", { href, target: "_blank", rel: "noopener" }, "看更多")] : null)
      );
    })
  );
  if (!items.length) $("#news-list").append(el("li", { class: "muted" }, "目前沒有消息"));
}

/* ---------- 成員 ---------- */

function memberCard(member) {
  const links = Object.entries(member.links || {})
    .map(([kind, url]) => {
      const href = safeUrl(url);
      return href ? el("a", { href, target: "_blank", rel: "noopener" }, LINK_LABELS[kind] || kind) : null;
    })
    .filter(Boolean);
  return el(
    "div",
    { class: "member" },
    avatar(member.name, member.photo),
    el(
      "div",
      {},
      el("p", { class: "member__name" }, member.name),
      member.role ? el("p", { class: "member__role" }, member.role) : null,
      member.interests ? el("p", { class: "member__interests" }, member.interests) : null,
      links.length ? el("p", { class: "member__links" }, links.flatMap((a, i) => (i ? [" · ", a] : [a]))) : null
    )
  );
}

function renderMembers(members) {
  const groups = new Map();
  for (const m of members) {
    const key = m.group || "成員";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  $("#member-groups").replaceChildren(
    ...[...groups].map(([group, list]) =>
      el("div", { class: "member-group" }, el("h3", {}, group), el("div", { class: "member-grid" }, list.map(memberCard)))
    )
  );
  $("#stat-members").textContent = String(members.filter((m) => m.group !== "校友").length);
}

/* ---------- 啟動 ---------- */

async function main() {
  try {
    const [site, projects, news, members] = await Promise.all([
      loadJSON("data/site.json"),
      loadJSON("data/projects.json"),
      loadJSON("data/news.json"),
      loadJSON("data/members.json"),
    ]);
    renderSite(site);
    renderProjects(projects);
    renderNews(news);
    renderMembers(members);
  } catch (err) {
    console.error(err);
    $("#top").prepend(el("div", { class: "container load-error", role: "alert" }, `內容載入失敗：${err.message}`));
  }
}

main();
