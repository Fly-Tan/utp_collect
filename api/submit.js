import { QUESTIONS } from "../lib/config.js";
import { addSubmission, saveWorkbook, listSubmissions } from "../lib/github-store.js";
import { buildWorkbook } from "../lib/excel.js";

function fail(res, status, message) {
  return res.status(status).json({ ok: false, message });
}

function clean(value, max = 500) {
  return String(value ?? "").trim().slice(0, max);
}

function deviceInfo(req) {
  const ua = String(req.headers["user-agent"] || "");
  const lower = ua.toLowerCase();
  let browser = "Unknown";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("chrome/")) browser = "Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/")) browser = "Safari";

  let os = "Unknown";
  if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad")) os = "iOS";
  else if (lower.includes("mac os")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";

  let deviceType = "Desktop";
  if (lower.includes("ipad") || lower.includes("tablet")) deviceType = "Tablet";
  else if (lower.includes("mobile") || lower.includes("iphone") || lower.includes("android")) deviceType = "Mobile";

  return {
    deviceType,
    browser,
    operatingSystem: os,
    language: clean(req.headers["accept-language"], 120),
    userAgent: ua.slice(0, 400),
    ipAddress: process.env.COLLECT_IP === "true"
      ? clean(req.headers["x-forwarded-for"], 120).split(",")[0].trim()
      : "",
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return fail(res, 405, "Method not allowed");

  const body = req.body || {};
  if (body.website) return res.status(200).json({ ok: true }); // honeypot

  const code = process.env.SUBMIT_CODE;
  if (code && body.code !== code) return fail(res, 403, "Invalid access code");

  const answers = body.answers && typeof body.answers === "object" ? body.answers : {};

  // Validate required fields and patterns.
  for (const q of QUESTIONS) {
    const raw = answers[q.id];
    const value = Array.isArray(raw) ? raw.join(",") : String(raw ?? "").trim();
    if (q.required && !value) {
      return fail(res, 400, `Missing: ${q.en.replace(" *", "")}`);
    }
    if (value && q.pattern && !new RegExp(q.pattern).test(value)) {
      return fail(res, 400, `Invalid format: ${q.en.replace(" *", "")}`);
    }
    if (value && q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return fail(res, 400, "Invalid email");
    }
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const submitTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ` +
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const record = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    submitTime,
    privacyAgreed: true,
  };
  for (const q of QUESTIONS) {
    const raw = answers[q.id];
    record[q.id] = Array.isArray(raw) ? raw.map((v) => clean(v, 200)) : clean(raw, 500);
  }
  Object.assign(record, deviceInfo(req));

  try {
    await addSubmission(record);

    if ((process.env.AUTO_EXPORT_XLSX || "true").toLowerCase() !== "false") {
      try {
        // Rebuild from the full saved list so the Excel file always has everything.
        const all = await listSubmissions();
        const rows = all.length ? all : [record];
        const buffer = await buildWorkbook(rows);
        await saveWorkbook(buffer);
      } catch (e) {
        // Do not fail the submission just because the optional Excel rebuild failed.
        console.error("Excel auto-export failed:", e.message);
      }
    }

    return res.status(200).json({ ok: true, id: record.id });
  } catch (err) {
    console.error("Submit failed:", err);
    return fail(res, 500, err.message || "Could not save response");
  }
}
