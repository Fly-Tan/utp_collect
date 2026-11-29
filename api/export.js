import { listSubmissions } from "../lib/github-store.js";
import { buildWorkbook } from "../lib/excel.js";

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
    const buffer = await buildWorkbook(rows);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="cny2027-responses-${stamp}.xlsx"`);
    res.setHeader("Content-Length", buffer.byteLength);
    return res.status(200).send(Buffer.from(buffer));
  } catch (err) {
    console.error("Export failed:", err);
    return res.status(500).json({ ok: false, message: err.message || "Export failed" });
  }
}
