// Uses a GitHub repository as a tiny persistent database.
// Every submission appends to data/submissions.json (and optionally rebuilds
// data/responses.xlsx), committed through the GitHub Contents API.

const DATA_PATH = "data/submissions.json";
const XLSX_PATH = "data/responses.xlsx";

function settings() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo || !/^[^/]+\/[^/]+$/.test(repo)) {
    throw new Error(
      "Server is missing GITHUB_TOKEN or GITHUB_REPO. See .env.example and README.md."
    );
  }
  const [owner, name] = repo.split("/");
  return {
    token,
    owner,
    name,
    branch: process.env.GITHUB_BRANCH || "main",
    api: `https://api.github.com/repos/${owner}/${name}/contents`,
  };
}

async function gh(url, options = {}) {
  const { token } = settings();
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "cny2027-form",
      ...(options.headers || {}),
    },
  });
  return res;
}

export async function readFile(path) {
  const s = settings();
  const res = await gh(`${s.api}/${path}?ref=${encodeURIComponent(s.branch)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  return {
    sha: data.sha,
    text: Buffer.from(String(data.content).replace(/\s/g, ""), "base64").toString("utf8"),
  };
}

async function commitFile(path, contentBase64, message, sha) {
  const s = settings();
  const payload = {
    message,
    content: contentBase64,
    branch: s.branch,
    ...(sha ? { sha } : {}),
  };
  const res = await gh(`${s.api}/${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`GitHub write failed (${res.status}): ${body.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function listSubmissions() {
  const file = await readFile(DATA_PATH);
  if (!file) return [];
  try {
    const parsed = JSON.parse(file.text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addSubmission(record) {
  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const current = await readFile(DATA_PATH);
    const rows = current ? JSON.parse(current.text || "[]") : [];
    rows.unshift(record); // newest first
    const content = Buffer.from(JSON.stringify(rows, null, 2), "utf8").toString("base64");
    try {
      await commitFile(
        DATA_PATH,
        content,
        `chore: add CNY 2027 response ${record.id}`,
        current && current.sha
      );
      return rows;
    } catch (err) {
      // Conflict means someone else wrote first; re-read and retry.
      if (err.status === 409 && attempt < maxAttempts - 1) continue;
      throw err;
    }
  }
  throw new Error("Could not save submission after retries.");
}

export async function saveWorkbook(buffer) {
  const current = await readFile(XLSX_PATH);
  const content = Buffer.from(buffer).toString("base64");
  await commitFile(
    XLSX_PATH,
    content,
    "chore: auto-update CNY 2027 Excel export",
    current && current.sha
  );
}

export const PATHS = { DATA_PATH, XLSX_PATH };
