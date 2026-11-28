"use strict";

const KEY = "juseong-links-v1";
const initialLinks = [
  { id: "pr-archive", title: "PR 커리어 아카이브", url: "https://juseong-pr-archive.josephhhong-prcareer.workers.dev" },
  { id: "prayer", title: "감사 기도제목", url: "https://josephhhong.github.io/prayer/" },
  { id: "blog", title: "네이버 블로그", url: "https://blog.naver.com/kidinthai" },
  { id: "instagram", title: "인스타그램", url: "https://www.instagram.com/josephhhong/" },
  { id: "youtube", title: "조세퐁의 음악공간", url: "https://www.youtube.com/@조세퐁의음악공간" }
];

const $ = (id) => document.getElementById(id);
let items;
let editingId = null;

function validLink(value) {
  if (!value || typeof value !== "object") throw new Error("링크 형식이 올바르지 않아.");
  const id = String(value.id || "");
  const title = String(value.title || "").trim();
  const rawUrl = String(value.url || "").trim();
  if (!id || id.length > 100 || !title || title.length > 100 || rawUrl.length > 2000) throw new Error("이름과 주소를 확인해 줘.");
  let url;
  try { url = new URL(rawUrl); } catch { throw new Error("올바른 주소를 입력해 줘."); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("http 또는 https 링크만 등록할 수 있어.");
  return { id, title, url: url.href };
}

function load() {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === null) return initialLinks.map(validLink);
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length > 1000) throw new Error("저장된 링크가 올바르지 않아.");
    return parsed.map(validLink);
  } catch {
    showNotice("저장된 링크를 읽을 수 없어. 이 브라우저의 저장 공간을 확인해 줘.");
    return initialLinks.map(validLink);
  }
}

function showNotice(message) { $("notice").textContent = message; $("notice").hidden = !message; }
function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { showNotice("브라우저에 저장할 수 없어. 저장 공간 또는 시크릿 모드 설정을 확인해 줘."); return false; }
  items = next;
  showNotice("");
  render();
  return true;
}

function moveLink(id, direction) {
  const from = items.findIndex((item) => item.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= items.length) return;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  if (save(next)) {
    document.querySelectorAll(".row")[to]
      ?.querySelector(direction < 0 ? ".move-up" : ".move-down")?.focus();
  }
}

function render() {
  const list = $("links");
  list.replaceChildren();
  $("empty").hidden = items.length !== 0;
  list.hidden = items.length === 0;
  for (const [index, item] of items.entries()) {
    const row = document.createElement("li"); row.className = "row";
    const link = document.createElement("a"); link.className = "link";
    link.href = item.url; link.target = "_blank"; link.rel = "noopener noreferrer";
    const title = document.createElement("span"); title.className = "link-title"; title.textContent = item.title;
    const domain = document.createElement("span"); domain.className = "link-domain"; domain.textContent = new URL(item.url).hostname.replace(/^www\./, "");
    const arrow = document.createElement("span"); arrow.className = "arrow"; arrow.setAttribute("aria-hidden", "true"); arrow.textContent = "↗";
    link.append(title, domain, arrow);
    const edit = document.createElement("button"); edit.className = "edit"; edit.type = "button"; edit.textContent = "수정";
    edit.setAttribute("aria-label", `${item.title} 수정`); edit.addEventListener("click", () => openEditor(item));
    const order = document.createElement("span"); order.className = "order";
    for (const [direction, className, label, symbol] of [[-1, "move-up", "위로 이동", "↑"], [1, "move-down", "아래로 이동", "↓"]]) {
      const button = document.createElement("button");
      button.className = `move ${className}`; button.type = "button";
      button.textContent = symbol; button.setAttribute("aria-label", `${item.title} ${label}`);
      button.title = label; button.disabled = index + direction < 0 || index + direction >= items.length;
      button.addEventListener("click", () => moveLink(item.id, direction));
      order.append(button);
    }
    row.append(link, order, edit); list.append(row);
  }
}

function openEditor(item = null) {
  editingId = item?.id || null;
  $("editor-title").textContent = item ? "링크 수정" : "링크 추가";
  $("title").value = item?.title || "";
  $("url").value = item?.url || "";
  $("remove").hidden = !item;
  $("form-error").hidden = true;
  $("editor").showModal();
  $("title").focus();
}

$("add").addEventListener("click", () => openEditor());
$("close").addEventListener("click", () => $("editor").close());
$("cancel").addEventListener("click", () => $("editor").close());
$("editor").addEventListener("click", (event) => { if (event.target === $("editor")) $("editor").close(); });
$("link-form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const item = validLink({ id: editingId || crypto.randomUUID(), title: $("title").value, url: $("url").value });
    const next = editingId ? items.map((link) => link.id === editingId ? item : link) : [item, ...items];
    if (save(next)) $("editor").close();
  } catch (error) { $("form-error").textContent = error.message; $("form-error").hidden = false; }
});
$("remove").addEventListener("click", () => {
  if (!editingId || !confirm("이 링크를 삭제할까?")) return;
  if (save(items.filter((link) => link.id !== editingId))) $("editor").close();
});
$("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ version: 1, links: items }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "juseong-links.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("import").addEventListener("click", () => $("import-file").click());
$("import-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    if (file.size > 1024 * 1024) throw new Error("1MB 이하의 파일을 선택해 줘.");
    const data = JSON.parse(await file.text());
    if (data.version !== 1 || !Array.isArray(data.links) || data.links.length > 1000) throw new Error("링크 서랍 백업 파일을 선택해 줘.");
    const next = data.links.map(validLink);
    if (new Set(next.map((item) => item.id)).size !== next.length) throw new Error("중복된 링크 ID가 있어.");
    if (confirm(`현재 이 브라우저에 저장된 링크 ${items.length}개를 백업 파일의 링크 ${next.length}개로 바꿀까?`)) save(next);
  } catch (error) { showNotice(error instanceof Error ? error.message : "파일을 읽을 수 없어."); }
  event.target.value = "";
});

items = load();
render();
