import { getEventConfig, saveEventConfig, getSubmissions } from "../lib/github-store.js";
import { THEMES } from "../lib/defaults.js";

function guard(req) {
  const configured = process.env.ADMIN_PASSWORD;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  return !!configured && supplied === configured;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!guard(req)) return res.status(401).json({ ok: false, message: "Unauthorized" });

  const slug = String(req.query.event || "");
  try {
    if (req.method === "GET") {
      const config = await getEventConfig(slug);
      if (!config) return res.status(404).json({ ok: false, message: "Event not found" });
      const rows = await getSubmissions(slug);
      return res.status(200).json({ ok: true, config, count: rows.length, themes: THEMES });
    }

    if (req.method === "POST") {
      const existing = await getEventConfig(slug);
      if (!existing) return res.status(404).json({ ok: false, message: "Event not found" });
      const body = req.body || {};
      const config = body.config;
      if (!config || !Array.isArray(config.questions)) {
        return res.status(400).json({ ok: false, message: "Invalid config" });
      }
      // Preserve identity / creation metadata
      config.slug = slug;
      config.createdAt = existing.createdAt;
      config.title = String(config.title || existing.title).trim();
      config.theme = THEMES.some(([v]) => v === config.theme) ? config.theme : existing.theme;
      config.active = config.active !== false;
      config.thankYouMessage = String(config.thankYouMessage ?? existing.thankYouMessage ?? "Your information has been recorded. Thank you!");
      config.closedMessage = String(config.closedMessage ?? existing.closedMessage ?? "This form is not accepting responses right now.");
      config.questions = config.questions.map((q, i) => ({
        id: String(q.id || `q${i + 1}`).trim().replace(/[^a-zA-Z0-9_]/g, "_"),
        label: String(q.label || q.id || `Question ${i + 1}`).trim(),
        type: ["text", "email", "tel", "radio", "checkbox", "select", "consent"].includes(q.type) ? q.type : "text",
        required: !!q.required,
        placeholder: String(q.placeholder || ""),
        hint: String(q.hint || ""),
        pattern: String(q.pattern || ""),
        prefix: String(q.prefix || ""),
        uppercase: !!q.uppercase,
        numericOnly: !!q.numericOnly,
        other: !!q.other,
        consentText: String(q.consentText || ""),
        options: Array.isArray(q.options)
          ? q.options.map((o) => (Array.isArray(o) ? [String(o[0]), String(o[1] ?? o[0])] : [String(o), String(o)])).filter((o) => o[0])
          : [],
        controls: String(q.controls || ""),
        dynamic: String(q.dynamic || ""),
      }));
      await saveEventConfig(slug, config);
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}
