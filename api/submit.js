import { getEventConfig, getSubmissions, addSubmission, saveWorkbook } from "../lib/github-store.js";
import { validateAnswers, deviceInfo } from "../lib/validate.js";
import { buildWorkbook } from "../lib/excel.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const slug = String(req.query.event || "");
  const body = req.body || {};
  if (body.website) return res.status(200).json({ ok: true }); // honeypot

  const code = process.env.SUBMIT_CODE;
  if (code && body.code !== code) return res.status(403).json({ ok: false, message: "Invalid access code" });

  try {
    const config = await getEventConfig(slug);
    if (!config) return res.status(404).json({ ok: false, message: "Event not found" });
    if (config.active === false) {
      return res.status(403).json({ ok: false, message: config.closedMessage || "This form is not accepting responses right now." });
    }

    const check = validateAnswers(config, body.answers || {});
    if (!check.ok) return res.status(400).json({ ok: false, message: check.errors.join(" · ") });

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      submitTime: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
      ...check.answers,
      ...deviceInfo(req),
    };

    await addSubmission(slug, record);

    if ((process.env.AUTO_EXPORT_XLSX || "true").toLowerCase() !== "false") {
      try {
        const rows = await getSubmissions(slug);
        const buffer = await buildWorkbook(rows.length ? rows : [record], config);
        await saveWorkbook(slug, buffer);
      } catch (e) {
        console.error("Excel auto-export failed:", e.message);
      }
    }

    return res.status(200).json({ ok: true, id: record.id });
  } catch (err) {
    console.error("Submit failed:", err);
    return res.status(500).json({ ok: false, message: err.message || "Could not save response" });
  }
}
