import { getEventConfig } from "../lib/github-store.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  const slug = String(req.query.event || "");
  try {
    const config = await getEventConfig(slug);
    if (!config) return res.status(404).json({ ok: false, message: "Event not found" });
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ok: true, config });
  } catch (err) {
    return res.status(400).json({ ok: false, message: err.message });
  }
}
