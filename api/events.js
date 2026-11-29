import { listEvents } from "../lib/github-store.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  try {
    return res.status(200).json({ ok: true, events: await listEvents() });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
}
