# Event Forms — multi-event response collector

A Vercel-ready platform where each event gets its **own shareable link**, its **own questions and theme**, an **admin-only results page**, and an **auto-updating Excel file in GitHub** — no external database.

```
/                          event list
/form.html?event=robotrack public form for RobotTrack (share this)
/results.html?event=...    admin-only live results + Excel download
/admin                     password-protected dashboard

GitHub repo (the "database"):
  events/registry.json
  events/<slug>/config.json        questions, theme, logo, active toggle, messages
  events/<slug>/submissions.json   all responses
  events/<slug>/responses.xlsx     auto-generated workbook (updated on every submit)
```

---

## 1. Push to GitHub

```bash
cd /workspace
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

**Keep the repo private** — it stores names, student IDs, emails and phone numbers. Visitors never touch GitHub directly; all reads/writes go through Vercel functions.

---

## 2. GitHub token

GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**:

- Repository access: **only** your repo
- Repository permissions → **Contents: Read and write**
- Copy the token (`github_pat_...`)

---

## 3. Deploy to Vercel

Import the repo into Vercel (framework preset: **Other**, no build command), then set:

| Variable | Value |
|---|---|
| `GITHUB_TOKEN` | token from step 2 |
| `GITHUB_REPO` | `YOUR_USERNAME/YOUR_REPO` |
| `GITHUB_BRANCH` | `main` |
| `ADMIN_PASSWORD` | your admin password for `/admin` and results |
| `PUBLIC_RESULTS` | `false` — results and Excel require the admin password |
| `AUTO_EXPORT_XLSX` | `true` (default) |
| `COLLECT_IP` | `false` (default) |

Deploy. Open `https://<your-project>.vercel.app/`.

---

## 4. How it works

**You (admin):** open `/admin`, log in, then:

- **+ New event** — title + slug (e.g. `robotrack`), theme, optional logo. Folders and default questions are created automatically.
- **Edit form** — change title, description, theme, logo, privacy notice, **thank-you message**, **closed message**, questions, and the **Form active** toggle.
- **Form active OFF** — the direct link shows a "Form closed" screen and the submit API refuses new responses (existing data stays intact).
- **Share this form** — the editor shows the exact direct link; copy it to participants. While the form is active, that link is all they need — they submit and see the thank-you message, with no access to results.
- **Results ↗** — admin-only live table (auto-refresh every 20s) with **Download Excel**.

**Respondents:** open the direct link, fill the form, submit. That's all.

**Results are private:** `/results.html?event=...` and `/api/export` require the admin password. Participants cannot see responses after submitting.

---

## 5. The live Excel file

Every submission appends a row to `events/<slug>/submissions.json` and regenerates:

```
events/<slug>/responses.xlsx
```

in the GitHub repo. That workbook is always current, so you can open it straight from GitHub and share it with whoever needs to work on the data. Two sheets:

- **Responses** — one row per submission (columns follow question order)
- **Summary** — counts per choice field (departments, positions, etc.)

You can also download it any time from the admin **Results** page.

---

## 6. Seed events

| Event | URL slug | Theme |
|---|---|---|
| RobotTrack | `robotrack` | dark tech (particles + reticle cursor) |
| CNY 2027 | `cny2027` | CNY red & gold |

New events default to the dark tech theme. Each event can use `tech`, `cny` or `minimal`.

---

## 7. Question config format

Each question in `config.json` supports:

| Key | Meaning |
|---|---|
| `id` | field name in Excel (e.g. `studentId`) |
| `label` | question shown to respondents |
| `type` | `text`, `email`, `tel`, `select`, `radio`, `checkbox`, `consent` |
| `required` | must be filled |
| `pattern` | regex validation, e.g. `^\\d{7,15}$` |
| `uppercase` | auto-uppercase input (used for Full Name) |
| `prefix` | e.g. `+60` shown before a phone field |
| `options` | `[["value","label"], ...]` for choices |
| `consentText` | exact consent sentence for a consent checkbox |
| `other` | adds an "Others" free-text option |
| `hint` | helper text under the input |

Event-level keys: `active` (accepting responses), `thankYouMessage`, `closedMessage`, `privacyNotice`, `logo`, `theme`, `description`.

---

## 8. Local preview

```bash
npm install
cp .env.example .env.local   # fill in
npm run dev                  # Vercel CLI: npm i -g vercel
npm run build:excel          # generate sample-robotrack.xlsx locally
```

---

## 9. Notes

- GitHub Contents API commits have rate limits — fine for event-scale usage (dozens to a few hundred responses). For thousands, swap `lib/github-store.js` for a real database.
- Concurrent submissions retry automatically on conflict.
- To stop collecting responses, turn **Form active** OFF in the admin editor (no redeploy needed).
- If you send me a logo image, I can commit it into the event folder and set `logo` to `/events/<slug>/logo.png`.
