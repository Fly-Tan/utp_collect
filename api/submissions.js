import { listSubmissions } from "../lib/github-store.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const configured = process.env.ADMIN_PASSWORD;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!configured || supplied !== configured) {
    return res.status(401).json({ ok: false, message: "Unauthorized" });
  }

  try {
    const rows = await listSubmissions();
    return res.status(200).json({ ok: true, count: rows.length, rows });
  } catch (err) {
    console.error("List failed:", err);
    return res.status(500).json({ ok: false, message: err.message || "Could not load responses" });
  }
}
