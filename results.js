import { esc, toast, applyTheme, eventSlugFromUrl } from "./ui.js";

const slug = eventSlugFromUrl();
let cols = [];

async function load() {
  try {
    const res = await fetch(`/api/results?event=${encodeURIComponent(slug)}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Could not load results");
    document.title = `${data.title} · Results`;
    document.getElementById("title").textContent = data.title;
    document.getElementById("count").textContent = `${data.count} response${data.count === 1 ? "" : "s"}`;
    document.getElementById("updated").textContent = `Auto-refreshes every 20s · last check ${new Date(data.updatedAt).toLocaleString()}`;

    cols = [...data.questions.map((q) => [q.id, q.label]), ["submitTime", "Submit time"]];
    document.getElementById("thead").innerHTML = `<tr>${cols.map(([, l]) => `<th>${esc(l)}</th>`).join("")}</tr>`;
    document.getElementById("tbody").innerHTML = data.rows.map((r) => `
      <tr>${cols.map(([k]) => {
        const v = r[k];
        const text = Array.isArray(v) ? v.join(", ") : (v ?? "");
        return `<td>${esc(text)}</td>`;
      }).join("")}</tr>
    `).join("") || `<tr><td colspan="${cols.length}" class="center muted">No responses yet</td></tr>`;
  } catch (err) {
    toast(err.message);
  }
}

document.getElementById("refreshBtn").addEventListener("click", load);
document.getElementById("excelBtn").addEventListener("click", () => {
  window.location.href = `/api/export?event=${encodeURIComponent(slug)}`;
});

(async function init() {
  applyTheme("tech");
  try {
    const cfg = await fetch(`/api/config?event=${encodeURIComponent(slug)}`).then((r) => r.json());
    if (cfg.ok) applyTheme(cfg.config.theme);
  } catch { /* keep default */ }
  await load();
  setInterval(load, 20000);
})();
