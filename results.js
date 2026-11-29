import { esc, toast, applyTheme, eventSlugFromUrl } from "./ui.js";

const slug = eventSlugFromUrl();
const PWD_KEY = "utp_admin_pwd";
let cols = [];

function password() {
  return sessionStorage.getItem(PWD_KEY) || "";
}
function authHeaders() {
  const p = password();
  return p ? { Authorization: `Bearer ${p}` } : {};
}
function showLogin() {
  document.getElementById("resultsBody").classList.add("hidden");
  const box = document.getElementById("loginBox");
  box.classList.remove("hidden");
}
function showResults() {
  document.getElementById("resultsBody").classList.remove("hidden");
  document.getElementById("loginBox").classList.add("hidden");
}

async function load() {
  try {
    const res = await fetch(`/api/results?event=${encodeURIComponent(slug)}`, { headers: authHeaders() });
    if (res.status === 401) { showLogin(); return; }
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Could not load results");
    showResults();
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
document.getElementById("loginBtn").addEventListener("click", () => {
  const p = document.getElementById("pwd").value.trim();
  if (!p) return toast("Enter the admin password");
  sessionStorage.setItem(PWD_KEY, p);
  document.getElementById("pwd").value = "";
  load();
});
document.getElementById("pwd").addEventListener("keydown", (e) => { if (e.key === "Enter") document.getElementById("loginBtn").click(); });
document.getElementById("excelBtn").addEventListener("click", async () => {
  try {
    const res = await fetch(`/api/export?event=${encodeURIComponent(slug)}`, { headers: authHeaders() });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      if (res.status === 401) { showLogin(); return; }
      throw new Error(d.message || `HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const cd = res.headers.get("content-disposition") || "";
    const name = (cd.match(/filename="([^"]+)"/) || [])[1] || `${slug}-responses.xlsx`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (err) { toast(err.message); }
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
