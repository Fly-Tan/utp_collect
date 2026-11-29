# CNY 2027 Response Form

A self-contained response collector with **automatic Excel export**, designed to be deployed on **Vercel** with zero database setup.

```
Public form  →  POST /api/submit  →  GitHub repo (data/submissions.json)
                                   ↳  data/responses.xlsx (auto-regenerated)
Admin page   →  GET  /api/submissions  (password protected)
Download     →  GET  /api/export        →  .xlsx download
```

Responses are stored **as a JSON file in your own private GitHub repository**. No external database, no monthly fee, no third-party service holding your attendees' data.

---

## 1. Create your repository

```bash
# In this folder
git init
git add .
git commit -m "Initial CNY 2027 form"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

> **Make the repository private.** It will contain names, student IDs, emails and phone numbers.

---

## 2. Create a GitHub access token

The server needs permission to write response files into your repo.

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens**.
2. **Generate new token**, name it `cny2027-form`, expiry as you prefer.
3. **Repository access** → **Only select repositories** → pick your repo.
4. **Permissions** → **Repository permissions** → **Contents: Read and write**.
5. Generate and copy the token (`github_pat_...`).

---

## 3. Deploy to Vercel

1. Vercel → **Add New… → Project** → import your GitHub repo.
2. Framework preset: **Other**. Build command: leave empty. Output directory: leave empty.
3. Add these **Environment Variables** (Production + Preview):

| Variable | Value | Notes |
|---|---|---|
| `GITHUB_TOKEN` | the token from step 2 | keep secret |
| `GITHUB_REPO` | `YOUR_USERNAME/YOUR_REPO` | e.g. `alice/cny2027-form` |
| `GITHUB_BRANCH` | `main` | optional, defaults to `main` |
| `ADMIN_PASSWORD` | a strong password | needed to view/export responses |
| `AUTO_EXPORT_XLSX` | `true` | optional, defaults to `true` |
| `COLLECT_IP` | `false` | optional, set `true` only if you really need IPs |
| `SUBMIT_CODE` | (leave unset) | optional, adds a shared code to submissions |

4. Click **Deploy**.

---

## 4. Use it

| What | Where |
|---|---|
| Public form | `https://<your-project>.vercel.app/` |
| Admin / view responses | `https://<your-project>.vercel.app/admin` |
| Download Excel directly | `https://<your-project>.vercel.app/api/export` (needs Bearer token / admin password) |

In the repo, two files are maintained automatically:

- `data/submissions.json` — every response, newest first
- `data/responses.xlsx` — formatted workbook with **Responses** and **Summary** sheets

The Excel workbook includes a Summary sheet with counts by department, position, T-shirt size (handy for ordering), dietary preference, programme and affiliation.

---

## 5. Run locally (optional)

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # requires Vercel CLI: npm i -g vercel
```

Without Vercel CLI you can still test the Excel generator alone:

```bash
npm run build:excel
```

---

## 6. Customise the form

All questions live in **`lib/config.js`** → `QUESTIONS`. Edit labels, options, validation patterns or add a field there; the form, validation and Excel columns all follow that file.

Supported field types: `text`, `email`, `tel`, `radio`, `checkbox`, `select`.

- `required: true` — must be filled
- `options: [[value, 中文], ...]` — choices
- `pattern: "..."` — regex validation (e.g. student ID `^\\d{7,15}$`)
- `other: true` — adds an "Others / 其他" free-text option
- `controls: "position"` — makes another select depend on this answer

---

## 7. Notes on privacy and limits

- The form shows the same privacy notice as the original and only collects what you configure.
- `ADMIN_PASSWORD` protects viewing/exporting; do not share it with respondents.
- GitHub Content API commits have a rate limit. This is fine for an event-scale form (dozens to a few hundred responses). If you expect thousands, switch the storage layer in `lib/github-store.js` to a real database.
- If two people submit at exactly the same moment, the store retries automatically on conflict.
- To stop collecting responses, either remove the `GITHUB_TOKEN` variable or pause the project in Vercel.
