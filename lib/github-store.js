// GitHub repository = database. One folder per event:
//   events/<slug>/config.json
//   events/<slug>/submissions.json
//   events/<slug>/responses.xlsx
//   events/registry.json  (list + small display meta)

const REGISTRY = "events/registry.json";

function settings() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo || !/^[^/]+\/[^/]+$/.test(repo)) {
    throw new Error("Missing GITHUB_TOKEN or GITHUB_REPO. See README.md.");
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

export function safeSlug(slug) {
  if (!/^[a-z0-9][a-z0-9-]{0,48}$/.test(String(slug || ""))) {
    throw new Error("Invalid event slug");
  }
  return slug;
}

async function gh(url, options = {}) {
  const { token } = settings();
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "utp-form-platform",
      ...(options.headers || {}),
    },
  });
  return res;
}

async function readFile(path) {
  const s = settings();
  const res = await gh(`${s.api}/${path}?ref=${encodeURIComponent(s.branch)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${body.slice(0, 200)}`);
  }
  const data = await res.json();
  return {
    sha: data.sha,
    text: Buffer.from(String(data.content).replace(/\s/g, ""), "base64").toString("utf8"),
  };
}

async function writeFile(path, content, message, sha) {
  const s = settings();
  const res = await gh(`${s.api}/${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      content: Buffer.from(content, "utf8").toString("base64"),
      branch: s.branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`GitHub write failed (${res.status}): ${body.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function writeBase64(path, base64, message, sha) {
  const s = settings();
  const res = await gh(`${s.api}/${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      content: base64,
      branch: s.branch,
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`GitHub write failed (${res.status}): ${body.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function readJson(path) {
  const file = await readFile(path);
  if (!file) return null;
  try { return JSON.parse(file.text); } catch { return null; }
}

// ---------- registry ----------

export async function getRegistry() {
  const r = await readJson(REGISTRY);
  return r && Array.isArray(r.events) ? r.events : [];
}

async function saveRegistry(events) {
  const current = await readFile(REGISTRY);
  await writeFile(
    REGISTRY,
    JSON.stringify({ events }, null, 2),
    "chore: update event registry",
    current && current.sha
  );
}

// ---------- events ----------

export async function listEvents() {
  const registry = await getRegistry();
  const out = [];
  for (const meta of registry) {
    const config = await getEventConfig(meta.slug).catch(() => null);
    out.push({
      slug: meta.slug,
      title: (config && config.title) || meta.title || meta.slug,
      description: (config && config.description) || meta.description || "",
      theme: (config && config.theme) || meta.theme || "tech",
      logo: (config && config.logo) || meta.logo || "",
    });
  }
  return out;
}

export async function getEventConfig(slug) {
  safeSlug(slug);
  return readJson(`events/${slug}/config.json`);
}

export async function saveEventConfig(slug, config) {
  safeSlug(slug);
  const current = await readFile(`events/${slug}/config.json`);
  await writeFile(
    `events/${slug}/config.json`,
    JSON.stringify(config, null, 2),
    `chore: update ${slug} form config`,
    current && current.sha
  );
  // keep registry meta in sync
  const registry = await getRegistry();
  let changed = false;
  registry.forEach((m) => {
    if (m.slug === slug) {
      m.title = config.title; m.description = config.description || "";
      m.theme = config.theme; m.logo = config.logo || "";
      changed = true;
    }
  });
  if (changed) await saveRegistry(registry);
}

export async function createEvent(slug, config) {
  safeSlug(slug);
  const existing = await getEventConfig(slug);
  if (existing) throw new Error("An event with that slug already exists");
  await writeFile(`events/${slug}/config.json`, JSON.stringify(config, null, 2), `feat: create ${slug} event`);
  await writeFile(`events/${slug}/submissions.json`, "[]", `feat: create ${slug} submissions`);
  const registry = await getRegistry();
  if (!registry.some((m) => m.slug === slug)) {
    registry.push({ slug, title: config.title, description: config.description || "", theme: config.theme, logo: config.logo || "" });
  }
  await saveRegistry(registry);
}

// ---------- submissions ----------

export async function getSubmissions(slug) {
  safeSlug(slug);
  const file = await readFile(`events/${slug}/submissions.json`);
  if (!file) return [];
  try {
    const v = JSON.parse(file.text);
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

export async function addSubmission(slug, record) {
  safeSlug(slug);
  const path = `events/${slug}/submissions.json`;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const current = await readFile(path);
    const rows = current ? JSON.parse(current.text || "[]") : [];
    rows.unshift(record);
    try {
      await writeFile(
        path,
        JSON.stringify(rows, null, 2),
        `chore: add ${slug} response ${record.id}`,
        current && current.sha
      );
      return rows;
    } catch (err) {
      if (err.status === 409 && attempt < 4) continue;
      throw err;
    }
  }
  throw new Error("Could not save submission after retries");
}

export async function saveWorkbook(slug, buffer) {
  safeSlug(slug);
  const path = `events/${slug}/responses.xlsx`;
  const current = await readFile(path);
  await writeBase64(
    path,
    Buffer.from(buffer).toString("base64"),
    `chore: auto-update ${slug} Excel export`,
    current && current.sha
  );
}

export { REGISTRY };
