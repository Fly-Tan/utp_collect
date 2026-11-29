const $ = (id) => document.getElementById(id);
const KEY = "cny2027_admin_pwd";
let pwd = sessionStorage.getItem(KEY) || "";

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 3200);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { Authorization: `Bearer ${pwd}`, ...(options.headers || {}) },
  });
  if (res.status === 401) {
    sessionStorage.removeItem(KEY);
    showLogin();
    throw new Error("Unauthorized");
  }
  return res;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function showLogin() {
  $("loginView").hidden = false;
  $("dataView").hidden = true;
  $("actions").hidden = true;
}

function showData() {
  $("loginView").hidden = true;
  $("dataView").hidden = false;
  $("actions").hidden = false;
}

async function load() {
  try {
    const res = await api("/api/submissions");
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Load failed");
    renderTable(data.rows || []);
    showData();
  } catch (err) {
    if (err.message !== "Unauthorized") toast(err.message);
  }
}

function renderTable(rows) {
  $("count").textContent = `${rows.length} response${rows.length === 1 ? "" : "s"}`;
  const preferred = [
    "submitTime", "fullName", "chineseName", "studentId", "email",
    "gender", "programme", "department", "position", "contactNumber",
    "tshirtSize", "foodPreference",
  ];
  const keys = rows.length
    ? [...preferred.filter((k) => k in rows[0]), ...Object.keys(rows[0]).filter((k) => !preferred.includes(k) && k !== "ipAddress")]
    : preferred;

  $("thead").innerHTML = `<tr>${keys.map((k) => `<th>${esc(k)}</th>`).join("")}</tr>`;
  $("tbody").innerHTML = rows.map((r) => `
    <tr>${keys.map((k) => {
      const v = r[k];
      const text = Array.isArray(v) ? v.join(", ") : (v ?? "");
      return `<td>${esc(text)}</td>`;
    }).join("")}</tr>
  `).join("");
}

async function download() {
  try {
    const res = await api("/api/export");
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.message || `HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const cd = res.headers.get("Content-Disposition") || "";
    const match = cd.match(/filename="([^"]+)"/);
    const name = match ? match[1] : "cny2027-responses.xlsx";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
    toast("Excel downloaded");
  } catch (err) {
    if (err.message !== "Unauthorized") toast(err.message);
  }
}

$("loginBtn").addEventListener("click", async () => {
  pwd = $("pwd").value.trim();
  if (!pwd) return toast("Enter the admin password");
  sessionStorage.setItem(KEY, pwd);
  await load();
});
$("pwd").addEventListener("keydown", (e) => { if (e.key === "Enter") $("loginBtn").click(); });
$("refreshBtn").addEventListener("click", load);
$("downloadBtn").addEventListener("click", download);
$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem(KEY); pwd = ""; $("pwd").value = ""; showLogin();
});

if (pwd) load(); else showLogin();
