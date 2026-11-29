# UTP STLELAB · Multi-Event Form Platform

A Vercel-ready platform where each event gets its **own shareable URL**, its **own questions and theme**, a **live public results page**, and an **auto-updating Excel file** — without any external database.

```
/                     event list
/form.html?event=robotrack      public form for RobotTrack
/results.html?event=robotrack   public live results table + Excel download
/admin                password-protected dashboard

GitHub repo (your "database"):
  events/registry.json
  events/<slug>/config.json        questions, theme, logo, privacy text
  events/<slug>/submissions.json   all responses
  events/<slug>/responses.xlsx     auto-generated workbook
```

---

## 1. Push to GitHub

```bash
cd /workspace
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

**Make the repo private** — it stores names, student IDs, emails and phone numbers. Public visitors never touch GitHub directly; all reads/writes go through your Vercel functions.

---

## 2. GitHub token

GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**:

- Repository access: **only** your repo
- Permissions → Repository permissions → **Contents: Read and write**
- Copy the token (`github_pat_...`)

---

## 3. Deploy to Vercel

Import the repo into Vercel (framework preset: **Other**, no build command), then set:

| Variable | Value |
|---|---|
| `GITHUB_TOKEN` | token from step 2 |
| `GITHUB_REPO` | `YOUR_USERNAME/YOUR_REPO` |
| `GITHUB_BRANCH` | `main` |
| `ADMIN_PASSWORD` | strong password for `/admin` |
| `PUBLIC_RESULTS` | `true` (default) — public results + Excel link |
| `AUTO_EXPORT_XLSX` | `true` (default) |
| `COLLECT_IP` | `false` (default) |

Deploy. Open `https://<your-project>.vercel.app/`.

---

## 4. Create and manage events

**You (admin):** open `/admin`, log in, then:

- **+ New event** — type a title and slug (e.g. `robotrack`), choose a theme, optional logo URL. The event folder, default questions, empty submissions file and share links are created automatically.
- **Edit form** — change title, description, theme, logo, privacy notice; add / edit / reorder / delete questions. Supported types: text, email, tel, select, radio, checkbox, consent.
- **Preview ↗** — see exactly what respondents see.
- **Results ↗** — live table, auto-refreshing every 20s, with a **Download Excel** button.

**Me (WorkBuddy):** I can access this repo, so you can also just tell me "add a new event called HackNight with a dark background and this logo" — I'll add `events/hacknight/config.json`, update the registry, and commit the code.

**Respondents:** open `/form.html?event=robotrack` (or click the event card on the home page). Share that URL anywhere.

**Public results:** `/results.html?event=robotrack` — anyone with the link can view responses live and download the Excel (set `PUBLIC_RESULTS=false` to require the admin password instead).

---

## 5. Seed events

| Event | URL slug | Theme | Default questions |
|---|---|---|---|
| RobotTrack | `robotrack` | dark tech (particles + reticle cursor) | your 8 requested fields + consent |
| CNY 2027 | `cny2027` | CNY red & gold | original CNY fields |

The dark tech theme is the default for new events. Each event can use `tech`, `cny` or `minimal`.

---

## 6. Question config format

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
| `consentText` | the exact consent sentence for a consent checkbox |
| `other` | adds an "Others" free-text option |
| `hint` | helper text under the input |

Excel columns follow the question order automatically, and the Summary sheet counts every choice field.

---

## 7. Local preview

```bash
npm install
cp .env.example .env.local   # fill in
npm run dev                  # Vercel CLI: npm i -g vercel
npm run build:excel          # generate sample-robotrack.xlsx locally
```

---

## 8. Notes

- GitHub Contents API commits have rate limits — fine for event-scale usage (dozens to a few hundred responses). For thousands, swap `lib/github-store.js` for a real database.
- Concurrent submissions retry automatically on conflict.
- To stop an event collecting responses, temporarily remove `GITHUB_TOKEN` from Vercel or pause the project.
- If you send me a logo image, I can commit it into the event folder and set `logo` to `/events/<slug>/logo.png`.
