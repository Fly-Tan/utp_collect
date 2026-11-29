import { initEffects } from "./effects.js";

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

export function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove("show"), 3200);
}

export function applyTheme(theme) {
  const chosen = ["tech", "cny", "minimal"].includes(theme) ? theme : "tech";
  document.body.classList.add(`theme-${chosen}`);
  if (chosen === "tech") {
    if (!document.getElementById("bg")) {
      const c = document.createElement("canvas");
      c.id = "bg"; c.setAttribute("aria-hidden", "true");
      document.body.prepend(c);
    }
    if (!document.querySelector(".cursor-ring")) {
      const ring = document.createElement("div");
      ring.className = "cursor-ring"; ring.setAttribute("aria-hidden", "true");
      ring.innerHTML = `
        <svg viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="24" stroke="rgba(255,51,85,0.3)" stroke-width="1"/>
          <g class="cr-spin-a"><circle class="cr-ink" cx="32" cy="32" r="27.5"
            stroke="rgba(255,23,68,0.8)" stroke-width="1.4" stroke-dasharray="56 34 22 61"/></g>
          <g class="cr-spin-b"><circle class="cr-ink" cx="32" cy="32" r="20.5"
            stroke="rgba(255,51,85,0.6)" stroke-width="1" stroke-dasharray="34 30 16 49"/></g>
        </svg>`;
      document.body.appendChild(ring);
    }
  }
  initEffects(chosen);
}

export function eventSlugFromUrl() {
  const url = new URL(window.location.href);
  return url.searchParams.get("event") || url.pathname.split("/").filter(Boolean).pop() || "";
}

export function formUrl(slug) { return `/form.html?event=${encodeURIComponent(slug)}`; }
export function resultsUrl(slug) { return `/results.html?event=${encodeURIComponent(slug)}`; }
