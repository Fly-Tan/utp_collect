// Dynamic event form — questions come from the event's config.json.
import { esc, toast, applyTheme, eventSlugFromUrl } from "./ui.js";

const $ = (id) => document.getElementById(id);
const page = $("page");
let CFG = null, QUESTIONS = [], answers = {}, index = 0, busy = false;

function valueOf(id) { return answers[id]; }
function progress() {
  const total = QUESTIONS.length + 2;
  $("pfill").style.width = `${Math.min(100, ((index + 1) / total) * 100)}%`;
}
function render(html) {
  page.classList.remove("anim"); void page.offsetWidth; page.classList.add("anim");
  page.innerHTML = html;
  window.scrollTo({ top: 0, behavior: "instant" });
  progress(); bind();
}

function renderClosed() {
  render(`
    <div class="spacer"></div>
    <div class="center">
      ${CFG.logo ? `<img class="logo-img" src="${esc(CFG.logo)}" alt="logo" />` : ""}
      <span class="eyebrow">${esc(CFG.title)}</span>
      <h1 style="margin:14px 0 10px">Form closed</h1>
      <p>${esc(CFG.closedMessage || "This form is not accepting responses right now.")}</p>
    </div>
    <div class="spacer"></div>
  `);
}

function renderIntro() {
  index = -1;
  const logo = CFG.logo ? `<img class="logo-img" src="${esc(CFG.logo)}" alt="logo" />` : "";
  render(`
    ${logo}
    <span class="eyebrow">${esc(CFG.slug)} · response form</span>
    <h1 style="margin:14px 0 10px">${esc(CFG.title)}</h1>
    ${CFG.description ? `<p>${esc(CFG.description)}</p>` : ""}
    <div class="card">
      <p><strong>Privacy notice</strong></p>
      <p>${esc(CFG.privacyNotice || "")}</p>
    </div>
    <div class="spacer"></div>
    <button class="btn btn-block" id="startBtn">Start →</button>
  `);
}

function optionsFor(q) {
  let opts = Array.isArray(q.options) ? q.options : [];
  if (q.controls && q.controls === "position" && valueOf("department")) {
    const src = QUESTIONS.find((x) => x.id === "department");
    const chosen = (src?.options || []).find(([v]) => v === valueOf("department"));
    if (chosen && Array.isArray(chosen[2])) opts = chosen[2];
  }
  if (q.other) opts = [...opts, ["__other__", "Others"]];
  return opts;
}

function otherHtml(q, current) {
  if (!q.other) return "";
  const arr = Array.isArray(current) ? current : [];
  const val = q.type === "checkbox"
    ? (arr.find((v) => String(v).startsWith("Others:")) || "").replace(/^Others:\s*/, "")
    : (String(current || "").startsWith("Others:") ? String(current).replace(/^Others:\s*/, "") : "");
  return `<label class="field hidden" id="otherWrap-${q.id}">
    <span>Please specify</span>
    <input type="text" id="other-${q.id}" value="${esc(val)}" placeholder="Type here…" />
  </label>`;
}

function renderQuestion() {
  const q = QUESTIONS[index];
  if (!q) return renderReview();
  const current = valueOf(q.id);
  let shown = current;
  if (q.other) {
    if (Array.isArray(current)) shown = current.map((v) => String(v).startsWith("Others:") ? "__other__" : v);
    else if (String(current || "").startsWith("Others:")) shown = "__other__";
  }
  let input = "";

  if (["text", "email", "tel"].includes(q.type)) {
    const prefix = q.prefix ? `<div class="input-prefix"><span>${esc(q.prefix)}</span>` : "";
    const numeric = q.numericOnly ? ` inputmode="numeric" pattern="[0-9]*"` : "";
    input = `${prefix}<input type="${q.type === "text" ? "text" : q.type}" id="ans-${q.id}"
      value="${esc(Array.isArray(current) ? "" : (current || ""))}"
      placeholder="${esc(q.placeholder || "")}" autocomplete="off"${numeric} />${q.prefix ? "</div>" : ""}`;
  } else if (q.type === "select") {
    input = `<select id="ans-${q.id}"><option value="">— Select —</option>
      ${optionsFor(q).map(([v, label]) => `<option value="${esc(v)}" ${current === v ? "selected" : ""}>${esc(label)}</option>`).join("")}
    </select>`;
  } else if (q.type === "consent") {
    input = `<label class="consent-box">
      <input type="checkbox" id="ans-${q.id}" ${current === "Agreed" ? "checked" : ""} />
      <span>${esc(q.consentText || CFG.privacyNotice || "I agree")}</span>
    </label>`;
  } else {
    const isMulti = q.type === "checkbox";
    const cur = isMulti ? (Array.isArray(shown) ? shown : []) : [];
    input = `<div class="opts">${optionsFor(q).map(([v, label]) => {
      const checked = isMulti ? cur.includes(String(v)) : shown === v;
      return `<label class="opt ${checked ? "selected" : ""}">
        <input type="${isMulti ? "checkbox" : "radio"}" name="q-${q.id}" value="${esc(v)}" ${checked ? "checked" : ""} />
        <span>${esc(label)}</span>
      </label>`;
    }).join("")}</div>${otherHtml(q, current)}`;
  }

  render(`
    <span class="eyebrow">Question ${index + 1} / ${QUESTIONS.length}</span>
    <h2 style="margin:14px 0 14px">${esc(q.label)}</h2>
    ${input}
    ${q.hint ? `<div class="hint">${esc(q.hint)}</div>` : ""}
    <div class="spacer"></div>
    <div class="form-actions">
      <button class="btn btn-ghost" id="backBtn">← Back</button>
      <button class="btn" id="nextBtn">${index === QUESTIONS.length - 1 ? "Review →" : "Next →"}</button>
    </div>
  `);
}

function validateCurrent() {
  const q = QUESTIONS[index];
  let v = valueOf(q.id);
  if (q.type === "consent") {
    v = $("ans-" + q.id)?.checked ? "Agreed" : "";
  } else if (q.type === "checkbox") {
    v = [...document.querySelectorAll(`input[name="q-${q.id}"]:checked`)].map((n) => n.value);
    if (q.other && v.includes("__other__")) {
      const spec = ($(`other-${q.id}`)?.value || "").trim();
      if (!spec) return { ok: false, msg: "Please specify 'Others'" };
      v = v.filter((x) => x !== "__other__").concat(`Others: ${spec}`);
    }
    answers[`${q.id}__other`] = ($(`other-${q.id}`)?.value || "").trim();
  } else if (q.type === "radio") {
    v = document.querySelector(`input[name="q-${q.id}"]:checked`)?.value || "";
  } else {
    const el = $(`ans-${q.id}`);
    v = el ? el.value.trim() : (v || "");
    if (q.numericOnly && v && !/^\d+$/.test(String(v))) return { ok: false, msg: `${q.label} must contain numbers only` };
    if (q.uppercase) v = v.toUpperCase();
    if (q.prefix && v && !v.startsWith(q.prefix)) v = q.prefix + v;
  }
  if (q.required && (!v || (Array.isArray(v) && !v.length))) return { ok: false, msg: `${q.label} is required` };
  if (v && q.pattern && !new RegExp(q.pattern).test(String(v))) return { ok: false, msg: `Invalid format · ${q.hint || q.label}` };
  if (v && q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v))) return { ok: false, msg: "Invalid email" };
  answers[q.id] = v;
  return { ok: true };
}

function renderReview() {
  index = QUESTIONS.length;
  const rows = QUESTIONS.map((q) => {
    const v = valueOf(q.id);
    const text = Array.isArray(v) ? v.join(", ") : (v || "");
    return `<div class="review-item"><div class="k">${esc(q.label)}</div><div class="v ${text ? "" : "missing"}">${text ? esc(text) : "—"}</div></div>`;
  }).join("");
  render(`
    <span class="eyebrow">Final step</span>
    <h2 style="margin:14px 0">Review your answers</h2>
    <div class="review-list">${rows}</div>
    <div class="spacer"></div>
    <div class="form-actions">
      <button class="btn btn-ghost" id="backBtn">← Back</button>
      <button class="btn" id="submitBtn" ${busy ? "disabled" : ""}>${busy ? "Submitting…" : "Submit →"}</button>
    </div>
  `);
}

function renderDone() {
  render(`
    <div class="spacer"></div>
    <div class="center">
      <svg class="done-icon" viewBox="0 0 72 72" fill="none">
        <circle cx="36" cy="36" r="34" fill="color-mix(in srgb, var(--accent) 18%, transparent)" stroke="var(--accent)" stroke-width="2"/>
        <path d="M22 37 L32 47 L51 27" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <h1>Thank you!</h1>
      <p>${esc(CFG.thankYouMessage || "Your information has been recorded. Thank you!")}</p>
    </div>
    <div class="spacer"></div>
  `);
  $("pfill").style.width = "100%";
}

async function submit() {
  if (busy) return;
  busy = true;
  const btn = $("submitBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Submitting…"; }
  try {
    const res = await fetch(`/api/submit?event=${encodeURIComponent(CFG.slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, website: "" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.message || `HTTP ${res.status}`);
    renderDone();
  } catch (err) {
    toast(`Submission failed: ${err.message}`);
    busy = false;
    if (btn) { btn.disabled = false; btn.textContent = "Submit →"; }
  }
}

function bind() {
  $("startBtn")?.addEventListener("click", () => { index = 0; renderQuestion(); });
  $("backBtn")?.addEventListener("click", () => {
    if (index === 0) renderIntro();
    else if (index === QUESTIONS.length) renderReview();
    else renderQuestion();
  });
  $("nextBtn")?.addEventListener("click", () => {
    const check = validateCurrent();
    if (!check.ok) return toast(check.msg);
    if (index === QUESTIONS.length - 1) renderReview();
    else { index += 1; renderQuestion(); }
  });
  $("submitBtn")?.addEventListener("click", submit);

  document.querySelectorAll('input[name^="q-"]').forEach((el) => {
    el.addEventListener("change", () => {
      const qid = el.name.slice(2);
      document.querySelectorAll(`input[name="q-${qid}"]`).forEach((n) => n.closest(".opt")?.classList.toggle("selected", n.checked));
      const q = QUESTIONS.find((x) => x.id === qid);
      if (q?.other) {
        const chosen = q.type === "checkbox"
          ? [...document.querySelectorAll(`input[name="q-${qid}"]:checked`)].some((n) => n.value === "__other__")
          : el.value === "__other__";
        const wrap = $(`otherWrap-${qid}`);
        if (wrap) wrap.classList.toggle("hidden", !chosen);
      }
    });
  });

  document.querySelectorAll('input[id^="ans-"]').forEach((el) => {
    el.addEventListener("input", () => {
      const q = QUESTIONS.find((x) => x.id === el.id.slice(4));
      if (q?.numericOnly) el.value = el.value.replace(/\D/g, "");
      else if (q?.uppercase) el.value = el.value.toUpperCase();
    });
  });
}

(async function init() {
  const slug = eventSlugFromUrl();
  try {
    if (!slug) throw new Error("Missing ?event= slug");
    const res = await fetch(`/api/config?event=${encodeURIComponent(slug)}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Event not found");
    CFG = data.config;
    QUESTIONS = CFG.questions || [];
    document.title = `${CFG.title} · Form`;
    applyTheme(CFG.theme);
    if (new URLSearchParams(location.search).get("preview") === "1") {
      $("banner").innerHTML = `<div class="preview-banner">Preview mode · answers are still saved</div>`;
    }
    if (CFG.active === false) renderClosed();
    else renderIntro();
  } catch (err) {
    page.innerHTML = `<div class="card"><h2>Unable to load form</h2><p>${esc(err.message)}</p><a class="btn btn-ghost" href="/">Back to events</a></div>`;
  }
})();
