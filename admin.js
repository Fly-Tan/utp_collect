// Admin dashboard: list events, create events, edit questions, open results.
import { esc, toast, applyTheme, formUrl, resultsUrl } from "./ui.js";

const $ = (id) => document.getElementById(id);
const KEY = "utp_admin_pwd";
let pwd = sessionStorage.getItem(KEY) || "";
let themes = [["tech", "Dark technology"], ["cny", "CNY red & gold"], ["minimal", "Clean light"]];
let current = null;
let editingIndex = -1;

applyTheme("tech");

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { Authorization: `Bearer ${pwd}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (res.status === 401) { logout(); throw new Error("Unauthorized"); }
  return res;
}

function show(id) {
  ["loginView", "appView", "createView", "editorView", "listView"].forEach((v) => $(v).classList.add("hidden"));
  if (id === "appView" || !id) {
    $("appView").classList.remove("hidden");
    $("listView").classList.remove("hidden");
  }
  if (id === "createView" || id === "editorView") $("appView").classList.remove("hidden");
  if (id) $(id).classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "instant" });
}

function logout() {
  sessionStorage.removeItem(KEY); pwd = ""; show("loginView");
}

async function loadEvents() {
  try {
    const res = await api("/api/admin-events");
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Could not load events");
    themes = data.themes || themes;
    fillThemes($("newTheme")); fillThemes($("cfgTheme"));
    $("eventList").innerHTML = data.events.map((e) => `
      <div class="card event-admin-card">
        <span class="eyebrow">${esc(e.theme)}</span>
        <h3 style="margin:10px 0 6px">${esc(e.title)}</h3>
        <p class="muted" style="font-size:13px">${esc(e.description || "No description")}</p>
        <p class="faint mono" style="font-size:12px;margin-top:6px">/${esc(e.slug)} · ${e.questionCount} questions</p>
        <p style="font-size:12px;margin-top:8px;font-weight:700;color:${e.active === false ? "#ff8a8a" : "#57d9a3"}">${e.active === false ? "● Form OFF" : "● Form ON"}</p>
        <div class="row">
          <button class="btn btn-sm" data-edit="${esc(e.slug)}">Edit form</button>
          <a class="btn btn-ghost btn-sm" href="${esc(formUrl(e.slug))}" target="_blank">Preview ↗</a>
          <a class="btn btn-ghost btn-sm" href="${esc(resultsUrl(e.slug))}" target="_blank">Results ↗</a>
        </div>
      </div>`).join("") || `<p class="muted">No events yet. Create one.</p>`;

    $("eventList").querySelectorAll("[data-edit]").forEach((b) => {
      b.addEventListener("click", () => openEditor(b.dataset.edit));
    });
  } catch (err) { toast(err.message); }
}

function fillThemes(select) {
  if (!select) return;
  select.innerHTML = themes.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
}

async function openEditor(slug) {
  try {
    const res = await api(`/api/admin-config?event=${encodeURIComponent(slug)}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Could not load event");
    current = data.config;
    $("cfgTitle").value = current.title || "";
    $("cfgSlug").value = current.slug || "";
    $("cfgTheme").value = current.theme || "tech";
    $("cfgLogo").value = current.logo || "";
    $("cfgDesc").value = current.description || "";
    $("cfgPrivacy").value = current.privacyNotice || "";
    $("cfgThanks").value = current.thankYouMessage || "";
    $("cfgClosed").value = current.closedMessage || "";
    $("cfgActive").checked = current.active !== false;
    $("formLink").value = `${location.origin}${formUrl(slug)}`;
    $("editTitle").textContent = current.title;
    $("previewLink").href = formUrl(slug) + "?preview=1";
    $("resultsLink").href = resultsUrl(slug);
    renderQuestions();
    show("editorView");
  } catch (err) { toast(err.message); }
}

function renderQuestions() {
  $("questionList").innerHTML = (current.questions || []).map((q, i) => `
    <div class="q-item">
      <div class="q-main">
        <strong>${i + 1}. ${esc(q.label)}</strong>
        <small class="mono">${esc(q.id)} · ${esc(q.type)}${q.required ? " · required" : ""}</small>
      </div>
      <div class="q-btns">
        <button class="icon-btn" title="Move up" data-up="${i}">↑</button>
        <button class="icon-btn" title="Move down" data-down="${i}">↓</button>
        <button class="icon-btn" title="Edit" data-editq="${i}">✎</button>
        <button class="icon-btn" title="Delete" data-delq="${i}">×</button>
      </div>
    </div>`).join("") || `<p class="muted">No questions yet.</p>`;

  $("questionList").querySelectorAll("[data-up]").forEach((b) => b.addEventListener("click", () => move(Number(b.dataset.up), -1)));
  $("questionList").querySelectorAll("[data-down]").forEach((b) => b.addEventListener("click", () => move(Number(b.dataset.down), 1)));
  $("questionList").querySelectorAll("[data-editq]").forEach((b) => b.addEventListener("click", () => openQuestion(Number(b.dataset.editq))));
  $("questionList").querySelectorAll("[data-delq]").forEach((b) => b.addEventListener("click", () => {
    current.questions.splice(Number(b.dataset.delq), 1); renderQuestions();
  }));
}

function move(i, dir) {
  const arr = current.questions;
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  renderQuestions();
}

function openQuestion(i) {
  editingIndex = i;
  const q = i >= 0 ? current.questions[i] : {
    id: `q${current.questions.length + 1}`, label: "New question", type: "text", required: false,
    placeholder: "", hint: "", pattern: "", prefix: "", consentText: "", options: [],
    uppercase: false, numericOnly: false, other: false,
  };
  $("qEditorTitle").textContent = i >= 0 ? `Edit: ${q.label}` : "New question";
  $("qId").value = q.id || "";
  $("qLabel").value = q.label || "";
  $("qType").value = q.type || "text";
  $("qPlaceholder").value = q.placeholder || "";
  $("qHint").value = q.hint || "";
  $("qPattern").value = q.pattern || "";
  $("qPrefix").value = q.prefix || "";
  $("qConsent").value = q.consentText || "";
  $("qOptions").value = (q.options || []).map((o) => Array.isArray(o) ? `${o[0]} | ${o[1]}` : o).join("\n");
  $("qRequired").checked = !!q.required;
  $("qUppercase").checked = !!q.uppercase;
  $("qNumeric").checked = !!q.numericOnly;
  $("qOther").checked = !!q.other;
  $("qEditor").classList.remove("hidden");
  $("qEditor").scrollIntoView({ behavior: "smooth", block: "start" });
}

function saveQuestion() {
  const q = {
    id: $("qId").value.trim(),
    label: $("qLabel").value.trim(),
    type: $("qType").value,
    required: $("qRequired").checked,
    placeholder: $("qPlaceholder").value.trim(),
    hint: $("qHint").value.trim(),
    pattern: $("qPattern").value.trim(),
    prefix: $("qPrefix").value.trim(),
    consentText: $("qConsent").value.trim(),
    uppercase: $("qUppercase").checked,
    numericOnly: $("qNumeric").checked,
    other: $("qOther").checked,
    options: $("qOptions").value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const parts = line.split("|").map((s) => s.trim());
      return parts.length > 1 ? [parts[0], parts.slice(1).join(" | ")] : [parts[0], parts[0]];
    }),
  };
  if (!q.id || !q.label) return toast("Field ID and label are required");
  if (editingIndex >= 0) current.questions[editingIndex] = q;
  else current.questions.push(q);
  $("qEditor").classList.add("hidden");
  renderQuestions();
}

async function saveConfig() {
  try {
    current.title = $("cfgTitle").value.trim();
    current.theme = $("cfgTheme").value;
    current.logo = $("cfgLogo").value.trim();
    current.description = $("cfgDesc").value.trim();
    current.privacyNotice = $("cfgPrivacy").value.trim();
    current.thankYouMessage = $("cfgThanks").value.trim();
    current.closedMessage = $("cfgClosed").value.trim();
    current.active = $("cfgActive").checked;
    const res = await api(`/api/admin-config?event=${encodeURIComponent(current.slug)}`, {
      method: "POST", body: JSON.stringify({ config: current }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Save failed");
    toast("Saved ✓");
    loadEvents();
  } catch (err) { toast(err.message); }
}

async function createEvent() {
  try {
    const body = {
      title: $("newTitle").value.trim(),
      slug: $("newSlug").value.trim(),
      description: $("newDesc").value.trim(),
      theme: $("newTheme").value,
      logo: $("newLogo").value.trim(),
    };
    const res = await api("/api/admin-events", { method: "POST", body: JSON.stringify(body) });
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Create failed");
    toast(`Created /${data.slug}`);
    show("appView");
    await loadEvents();
    openEditor(data.slug);
  } catch (err) { toast(err.message); }
}

$("loginBtn").addEventListener("click", async () => {
  pwd = $("pwd").value.trim();
  if (!pwd) return toast("Enter the admin password");
  sessionStorage.setItem(KEY, pwd);
  show("appView");
  await loadEvents();
});
$("pwd").addEventListener("keydown", (e) => { if (e.key === "Enter") $("loginBtn").click(); });
$("refreshBtn").addEventListener("click", loadEvents);
$("logoutBtn").addEventListener("click", logout);
$("newBtn").addEventListener("click", () => show("createView"));
$("cancelNewBtn").addEventListener("click", () => show("appView"));
$("createBtn").addEventListener("click", createEvent);
$("addQBtn").addEventListener("click", () => openQuestion(-1));
$("cancelQBtn").addEventListener("click", () => $("qEditor").classList.add("hidden"));
$("saveQBtn").addEventListener("click", saveQuestion);
$("saveConfigBtn").addEventListener("click", saveConfig);
$("copyFormLink").addEventListener("click", async () => {
  const link = $("formLink").value;
  try { await navigator.clipboard.writeText(link); toast("Link copied ✓"); }
  catch { $("formLink").select(); document.execCommand("copy"); toast("Link copied ✓"); }
});

$("qType").innerHTML = [
  ["text", "Text"], ["email", "Email"], ["tel", "Phone"], ["select", "Dropdown"],
  ["radio", "Single choice"], ["checkbox", "Multiple choice"], ["consent", "Consent checkbox"],
].map(([v, l]) => `<option value="${v}">${l}</option>`).join("");

if (pwd) { show("appView"); loadEvents(); } else show("loginView");
