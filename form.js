// CNY 2027 response form — no framework, no build step.
const $ = (id) => document.getElementById(id);
const page = $("page");
const pfill = $("pfill");

let CFG = null;
let QUESTIONS = [];
let answers = {};
let index = 0;
let submitted = false;
let busy = false;

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove("show"), 3200);
}

function setValue(id, value) {
  answers[id] = value;
}

function valueOf(id) {
  return answers[id];
}

function positionsFor(dept) {
  const map = CFG.positions || {};
  return map[dept] || map.default || [["Member", "成员"]];
}

function visibleQuestions() {
  return QUESTIONS;
}

function progress() {
  const total = QUESTIONS.length + 2; // intro + questions + review
  const done = index + 1;
  pfill.style.width = `${Math.min(100, (done / total) * 100)}%`;
}

function render(html, dir = "right") {
  page.classList.remove("aR", "aL");
  void page.offsetWidth;
  page.classList.add(dir === "left" ? "aL" : "aR");
  page.innerHTML = html;
  window.scrollTo({ top: 0, behavior: "instant" });
  progress();
  bind();
}

function renderIntro() {
  index = -1;
  const n = CFG.privacyNotice || {};
  render(`
    <div class="kicker">Information Form · 信息收集表</div>
    <h1>CNY 2027<span class="zh">农历新年 2027</span></h1>
    <div class="card">
      <p><strong>Privacy Notice 隐私说明</strong></p>
      <p>${esc(n.en)}</p>
      <p class="zh">${esc(n.zh)}</p>
    </div>
    <div class="spacer"></div>
    <button class="btn-primary" id="startBtn">Start 开始</button>
  `);
}

function optionsHtml(q, current) {
  let opts = q.options || [];
  if (q.dynamic === "position") opts = positionsFor(valueOf("department"));
  const other = q.other ? [["__other__", "Others / 其他"]] : [];
  const all = [...opts, ...other];
  const isMulti = q.type === "checkbox";
  const cur = isMulti ? (Array.isArray(current) ? current : []) : [];

  return all.map(([val, zh]) => {
    const value = String(val);
    const checked = isMulti ? cur.includes(value) : current === value;
    const labelZh = String(value).startsWith("__") ? "" : `<span class="zh">${esc(zh)}</span>`;
    const shown = value === "__other__" ? "Others / 其他" : esc(value);
    return `
      <label class="opt ${checked ? "selected" : ""}">
        <input type="${isMulti ? "checkbox" : "radio"}" name="q-${q.id}" value="${esc(value)}" ${checked ? "checked" : ""} />
        <span><span class="en">${shown}</span>${labelZh}</span>
      </label>`;
  }).join("");
}

function otherInputHtml(q, current) {
  if (!q.other) return "";
  const isMulti = q.type === "checkbox";
  const arr = Array.isArray(current) ? current : [];
  const val = isMulti
    ? (arr.find((v) => String(v).startsWith("Others:")) || "").replace(/^Others:\s*/, "")
    : (String(current || "").startsWith("Others:") ? String(current).replace(/^Others:\s*/, "") : "");
  return `
    <label class="field" id="otherWrap-${q.id}" ${val ? "" : "hidden"}>
      <span>Please specify 请注明</span>
      <input type="text" id="other-${q.id}" value="${esc(val)}" placeholder="Type here…" />
    </label>`;
}

function renderQuestion(dir = "right") {
  const q = visibleQuestions()[index];
  if (!q) return renderReview();
  const current = valueOf(q.id);
  let displayCurrent = current;
  if (q.other) {
    if (Array.isArray(current)) {
      displayCurrent = current.map((v) => (String(v).startsWith("Others:") ? "__other__" : v));
    } else if (String(current || "").startsWith("Others:")) {
      displayCurrent = "__other__";
    }
  }
  let input = "";

  if (q.type === "text" || q.type === "email" || q.type === "tel") {
    const prefix = q.prefix ? `<div class="input-prefix"><span>${esc(q.prefix)}</span>` : "";
    const suffix = q.prefix ? "</div>" : "";
    input = `${prefix}<input type="${q.type === "text" ? "text" : q.type}" id="ans-${q.id}" value="${esc(Array.isArray(current) ? "" : (current || ""))}" placeholder="${esc(q.placeholder || "")}" autocomplete="off" />${suffix}`;
  } else if (q.type === "select") {
    let opts = q.options || [];
    if (q.dynamic === "position") opts = positionsFor(valueOf("department"));
    input = `<select id="ans-${q.id}">
      <option value="">— Select / 请选择 —</option>
      ${opts.map(([v, zh]) => `<option value="${esc(v)}" ${current === v ? "selected" : ""}>${esc(v)} — ${esc(zh)}</option>`).join("")}
    </select>`;
  } else {
    input = `<div class="opts">${optionsHtml(q, displayCurrent)}</div>${otherInputHtml(q, current)}`;
  }

  render(`
    <div class="kicker">Question ${index + 1} / ${QUESTIONS.length}</div>
    <h2>${esc(q.en)}<span class="zh">${esc(q.zh)}</span></h2>
    ${input}
    ${q.hint ? `<div class="hint">${esc(q.hint)}</div>` : ""}
    <div class="spacer"></div>
    <div class="row">
      <button class="btn-secondary" id="backBtn">Back 返回</button>
      <button class="btn-primary" id="nextBtn">${index === QUESTIONS.length - 1 ? "Review 检查" : "Next 下一题"}</button>
    </div>
  `, dir);
}

function validateCurrent() {
  const q = visibleQuestions()[index];
  let v = valueOf(q.id);

  if (q.type === "checkbox") {
    const values = Array.isArray(v) ? v : [];
    if (q.other) {
      const otherText = ($(`other-${q.id}`)?.value || "").trim();
      if (values.includes("__other__")) {
        if (!otherText) return { ok: false, msg: "Please specify 'Others' 请注明其他" };
        const filtered = values.filter((x) => x !== "__other__");
        v = [...filtered, `Others: ${otherText}`];
      }
    }
    if (q.required && (!v || (Array.isArray(v) && v.length === 0))) {
      return { ok: false, msg: "This field is required 此项为必填" };
    }
    answers[q.id] = v;
    return { ok: true };
  }

  if (q.other && String(v || "") === "__other__") {
    const otherText = ($(`other-${q.id}`)?.value || "").trim();
    if (!otherText) return { ok: false, msg: "Please specify 'Others' 请注明其他" };
    v = `Others: ${otherText}`;
  }

  // Selects and text inputs are read from the DOM; radios/checkboxes are
  // kept in answers by their change handlers.
  if (q.type !== "radio" && q.type !== "checkbox") {
    const el = $(`ans-${q.id}`);
    if (el) v = el.value.trim();
  }

  if (q.required && !String(v ?? "").trim()) {
    return { ok: false, msg: "This field is required 此项为必填" };
  }
  if (v && q.pattern && !new RegExp(q.pattern).test(String(v))) {
    return { ok: false, msg: `Invalid format 格式不正确 · ${q.hint || ""}` };
  }
  if (v && q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v))) {
    return { ok: false, msg: "Invalid email 邮箱格式不正确" };
  }
  answers[q.id] = v;
  return { ok: true };
}

function renderReview(dir = "right") {
  index = QUESTIONS.length;
  const rows = QUESTIONS.map((q) => {
    const v = valueOf(q.id);
    const text = Array.isArray(v) ? v.join(", ") : (v || "");
    const label = q.en.replace(" *", "");
    return `<div class="review-item"><div class="k">${esc(label)}</div><div class="v ${text ? "" : "missing"}">${text ? esc(text) : "—"}</div></div>`;
  }).join("");
  render(`
    <div class="kicker">Final step · 最后一步</div>
    <h2>Review your answers<br><span class="zh">检查您的答案</span></h2>
    <div class="review-list">${rows}</div>
    <div class="spacer"></div>
    <div class="row">
      <button class="btn-secondary" id="backBtn">Back 返回</button>
      <button class="btn-primary" id="submitBtn" ${busy ? "disabled" : ""}>${busy ? "Submitting…" : "Submit 提交"}</button>
    </div>
  `, dir);
}

function renderDone() {
  submitted = true;
  render(`
    <div class="spacer"></div>
    <div style="text-align:center">
      <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true" style="margin:0 auto">
        <circle cx="36" cy="36" r="34" fill="rgba(255,215,150,.18)" stroke="#ffd796" stroke-width="2"/>
        <path d="M22 37 L32 47 L51 27" fill="none" stroke="#ffd796" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <h1>Thank you!<span class="zh">感谢您的填写！</span></h1>
      <p>Your information has been recorded.<br><span class="zh">您的信息已成功提交。</span></p>
      <button class="btn-secondary" id="againBtn" style="margin-top:14px">Fill again 再填一次</button>
    </div>
    <div class="spacer"></div>
  `);
  pfill.style.width = "100%";
}

async function submit() {
  if (busy) return;
  busy = true;
  const btn = $("submitBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Submitting…"; }
  try {
    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, website: "" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.message || `HTTP ${res.status}`);
    renderDone();
  } catch (err) {
    toast(`Failed 提交失败: ${err.message}`);
    busy = false;
    if (btn) { btn.disabled = false; btn.textContent = "Submit 提交"; }
  }
}

function bind() {
  $("startBtn")?.addEventListener("click", () => { index = 0; renderQuestion(); });
  $("backBtn")?.addEventListener("click", () => {
    if (index === 0) renderIntro();
    else if (index === QUESTIONS.length) renderReview("left");
    else renderQuestion("left");
  });
  $("nextBtn")?.addEventListener("click", () => {
    const check = validateCurrent();
    if (!check.ok) return toast(check.msg);
    if (index === QUESTIONS.length - 1) renderReview();
    else { index += 1; renderQuestion(); }
  });
  $("submitBtn")?.addEventListener("click", submit);
  $("againBtn")?.addEventListener("click", () => {
    answers = {}; index = 0; busy = false; submitted = false; renderIntro();
  });

  document.querySelectorAll('input[name^="q-"]').forEach((el) => {
    el.addEventListener("change", () => {
      const qid = el.name.slice(2);
      const q = QUESTIONS.find((x) => x.id === qid);
      document.querySelectorAll(`input[name="q-${qid}"]`).forEach((n) => {
        n.closest(".opt")?.classList.toggle("selected", n.checked);
      });
      if (q?.type === "checkbox") {
        const selected = [...document.querySelectorAll(`input[name="q-${qid}"]:checked`)].map((n) => n.value);
        answers[qid] = selected;
      } else {
        answers[qid] = el.value;
      }
      if (q?.other) {
        const chosen = q.type === "checkbox"
          ? (answers[qid] || []).includes("__other__")
          : answers[qid] === "__other__";
        const wrap = $(`otherWrap-${qid}`);
        if (wrap) wrap.hidden = !chosen;
      }
      if (q?.controls === "position") {
        answers.position = "";
      }
    });
  });

  document.querySelectorAll('[id^="other-"]').forEach((el) => {
    el.addEventListener("input", () => {});
  });

  $("ans-department")?.addEventListener("change", (e) => {
    answers.department = e.target.value;
    const q = QUESTIONS.find((x) => x.id === "department");
    if (q?.controls === "position") {
      answers.position = "";
      const sel = $("ans-position");
      if (sel) {
        sel.innerHTML = `<option value="">— Select / 请选择 —</option>` +
          positionsFor(e.target.value).map(([v, zh]) => `<option value="${esc(v)}">${esc(v)} — ${esc(zh)}</option>`).join("");
      }
    }
  });
}

(async function init() {
  try {
    const res = await fetch("/api/config");
    const data = await res.json();
    if (!data.ok) throw new Error("config unavailable");
    CFG = data;
    QUESTIONS = data.questions || [];
    renderIntro();
  } catch (err) {
    page.innerHTML = `<div class="card"><h2>Unable to load form</h2><p>${esc(err.message)}</p><button class="btn-secondary" onclick="location.reload()">Retry</button></div>`;
  } finally {
    setTimeout(() => $("loader")?.classList.add("off"), 250);
  }
})();
