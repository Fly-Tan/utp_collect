// Public form configuration (safe to expose: no secrets here).
import {
  SITE_TITLE, PRIVACY_NOTICE, QUESTIONS, GENDERS,
  POSITIONS, DEFAULT_POSITIONS,
} from "../lib/config.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=300");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }
  return res.status(200).json({
    ok: true,
    siteTitle: SITE_TITLE,
    privacyNotice: PRIVACY_NOTICE,
    questions: QUESTIONS,
    genders: GENDERS,
    positions: { ...POSITIONS, default: DEFAULT_POSITIONS },
  });
}
