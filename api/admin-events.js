import { listEvents, getEventConfig, createEvent } from "../lib/github-store.js";
import { newEventConfig, THEMES } from "../lib/defaults.js";

function guard(req) {
  const configured = process.env.ADMIN_PASSWORD;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  return !!configured && supplied === configured;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!guard(req)) return res.status(401).json({ ok: false, message: "Unauthorized" });

  try {
    if (req.method === "GET") {
      const events = await listEvents();
      const withCounts = [];
      for (const e of events) {
        const cfg = await getEventConfig(e.slug).catch(() => null);
        withCounts.push({ ...e, active: cfg ? cfg.active !== false : true, questionCount: cfg && cfg.questions ? cfg.questions.length : 0 });
      }
      return res.status(200).json({ ok: true, events: withCounts, themes: THEMES });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const slug = String(body.slug || "").toLowerCase().trim().replace(/\s+/g, "-");
      const title = String(body.title || "").trim();
      if (!slug || !title) return res.status(400).json({ ok: false, message: "Slug and title are required" });
      const theme = THEMES.some(([v]) => v === body.theme) ? body.theme : "tech";
      const config = newEventConfig(slug, title, String(body.description || "").trim(), theme, String(body.logo || "").trim());
      await createEvent(slug, config);
      return res.status(200).json({ ok: true, slug });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}
