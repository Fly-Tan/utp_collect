import { DEFAULT_CONSENT_TEXT } from "./defaults.js";

export function clean(value, max = 500) {
  return String(value ?? "").trim().slice(0, max);
}

export function validateAnswers(config, answers) {
  const questions = (config && config.questions) || [];
  const errors = [];
  const cleanAnswers = {};

  for (const q of questions) {
    const raw = answers && answers[q.id];
    let value;

    if (q.type === "checkbox") {
      const arr = Array.isArray(raw) ? raw.map((v) => clean(v, 200)) : [];
      if (q.other) {
        const spec = clean(answers[`${q.id}__other`], 200);
        const idx = arr.indexOf("__other__");
        if (idx !== -1) arr.splice(idx, 1, spec ? `Others: ${spec}` : "Others");
      }
      value = arr;
      if (q.required && arr.length === 0) errors.push(`${q.label || q.id} is required`);
    } else {
      value = clean(raw, q.type === "consent" ? 500 : 500);
      if (q.type === "consent") {
        if (q.required && !value) errors.push(`${q.label || q.id} must be agreed`);
      } else {
        if (q.uppercase) value = value.toUpperCase();
        if (q.required && !value) errors.push(`${q.label || q.id} is required`);
        if (value && q.pattern) {
          try {
            if (!new RegExp(q.pattern).test(value)) errors.push(`Invalid format: ${q.label || q.id}`);
          } catch { /* bad regex in config: ignore */ }
        }
        if (value && q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          errors.push(`Invalid email: ${q.label || q.id}`);
        }
      }
    }
    cleanAnswers[q.id] = value;
  }
  return { ok: errors.length === 0, errors, answers: cleanAnswers };
}

export function deviceInfo(req) {
  const ua = String(req.headers["user-agent"] || "");
  const lower = ua.toLowerCase();
  let browser = "Unknown";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("chrome/")) browser = "Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/")) browser = "Safari";
  let operatingSystem = "Unknown";
  if (lower.includes("windows")) operatingSystem = "Windows";
  else if (lower.includes("android")) operatingSystem = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad")) operatingSystem = "iOS";
  else if (lower.includes("mac os")) operatingSystem = "macOS";
  else if (lower.includes("linux")) operatingSystem = "Linux";
  let deviceType = "Desktop";
  if (lower.includes("ipad") || lower.includes("tablet")) deviceType = "Tablet";
  else if (lower.includes("mobile") || lower.includes("iphone") || lower.includes("android")) deviceType = "Mobile";
  return {
    deviceType,
    browser,
    operatingSystem,
    language: clean(req.headers["accept-language"], 120),
    userAgent: ua.slice(0, 400),
    ipAddress: process.env.COLLECT_IP === "true" ? clean(req.headers["x-forwarded-for"], 120).split(",")[0].trim() : "",
  };
}

export { DEFAULT_CONSENT_TEXT };
