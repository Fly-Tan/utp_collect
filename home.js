import { esc, applyTheme, toast, formUrl } from "./ui.js";

applyTheme("tech");

async function load() {
  try {
    const res = await fetch("/api/events");
    const data = await res.json();
    if (!data.ok) throw new Error(data.message || "Could not load events");
    const grid = document.getElementById("events");
    if (!data.events.length) {
      grid.innerHTML = `<p class="muted">No events yet. Ask the admin to create one.</p>`;
      return;
    }
    grid.innerHTML = data.events.map((e) => {
      const logo = e.logo
        ? `<img class="logo" src="${esc(e.logo)}" alt="${esc(e.title)} logo" />`
        : `<div class="initial">${esc(e.title.slice(0, 2).toUpperCase())}</div>`;
      return `
        <a class="card event-card theme-${esc(e.theme)}" href="${esc(formUrl(e.slug))}">
          ${logo}
          <h3>${esc(e.title)}</h3>
          <p class="meta">${esc(e.description || "Click to open the response form")}</p>
          <p class="meta mono">/${esc(e.slug)}</p>
        </a>`;
    }).join("");
  } catch (err) {
    toast(err.message);
  }
}

load();
