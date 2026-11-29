import { getEventConfig, getSubmissions } from "../lib/github-store.js";

function authorized(req) {
  if ((process.env.PUBLIC_RESULTS || "true").toLowerCase() !== "false") return true;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  return process.env.ADMIN_PASSWORD && supplied === process.env.ADMIN_PASSWORD;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  if (!authorized(req)) return res.status(401).json({ ok: false, message: "Unauthorized" });

  const slug = String(req.query.event || "");
  try {
    const config = await getEventConfig(slug);
    if (!config) return res.status(404).json({ ok: false, message: "Event not found" });
    const rows = await getSubmissions(slug);
    const safeRows = rows.map(({ ipAddress, userAgent, ...rest }) => rest);
    return res.status(200).json({
      ok: true,
      title: config.title,
      questions: config.questions || [],
      count: safeRows.length,
      rows: safeRows,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}
