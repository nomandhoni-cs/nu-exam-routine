# NU Exam Routine — Workflow & Data Guide

This repo is a static Astro site that generates National University (NU) Bangladesh exam routine pages from JSON data.

The goal: when a new NU exam routine is published (PDF/image/notice), you can add one JSON file and the site will generate:
- a routine page
- a department-wise page for every department (shareable URL)
- OG images (build-time)
- sitemap entries
- structured data (JSON-LD)

---

## 1) Where to get official routines (source of truth)

Always verify against the official National University notice/PDF.

- NU website: https://www.nu.ac.bd/
- NU recent notices: https://www.nu.ac.bd/recent-notice.php
- NU exam notices (filtered): https://www.nu.ac.bd/recent-notice.php?notice_category=42&faculty_id=&dept_id=

When you give me (the agent) a PDF/image/link, I should:
1. Confirm it is from NU (or clearly cite the source).
2. Extract the exam name, session/year, exam code, start date, daily time, and the full date/code/subject table.
3. Map each subject code to the correct department (using the catalog + the notice).
4. Produce/update a routine JSON file under `src/data/routines/`.
5. Run `npm run build` and confirm the pages render correctly.

---

## 2) Quick "add a new routine" checklist

1. **Create a JSON file** in `src/data/routines/`.
   - File name should match the id, e.g. `honours-3rd-year-2025.json`.
2. **Fill the routine metadata** (program, year, session, dates, time, source URL/PDF).
3. **Add departments and exams** (date + code + optional title).
4. **Verify**:
   - dates are ISO `YYYY-MM-DD`
   - codes match the official notice
   - department IDs are URL-safe slugs (lowercase, hyphens)
   - `groups` list matches the departments
5. **Build**:
   ```bash
   npm install
   npm run build
   npm run preview
   ```
6. **Spot-check**:
   - routine page: `/routine/<program>/<year>/<session>/`
   - one department page: `/routine/<program>/<year>/<session>/<dept-id>/`
   - query param: `/routine/<program>/<year>/<session>/?dept=<dept-id>` selects the dept
   - OG image: `/og/<program>-<year>-<session>.png`
   - sitemap includes the new URLs

---

## 3) File locations

```text
src/
  data/
    routines/                 # <-- ADD NEW ROUTINES HERE (one JSON per routine)
      honours-4th-year-2025.json
    subjects/                 # Reference catalogs (subject/department mappings)
      honours-catalog.json
      degree-catalog.json
      masters-catalog.json
    site.ts                   # Site name, URL, featured routine id, defaults
    types.ts                  # TypeScript schema (source of truth for shape)
  pages/
    index.astro               # Home (featured routine + catalog)
    routine/[program]/[year]/[session]/index.astro
    routine/[program]/[year]/[session]/[dept].astro
    og/[slug].png.ts          # Build-time OG image generator
  components/RoutineView.astro
  scripts/routine-page.js     # Client-side countdown/filter/pin/share logic
  styles/global.css           # THEME (single source of truth)
public/                       # Static assets (favicons, logo, robots.txt)
WORKFLOW.md                   # This file
astro.config.mjs              # Astro config (site URL, sitemap)
wrangler.jsonc                # Cloudflare static assets config
```

---

## 4) Routine JSON schema (example)

Save as `src/data/routines/<id>.json`.

```json
{
  "id": "honours-4th-year-2025",
  "program": "honours",
  "programLabel": "Honours",
  "programLabelBn": "অনার্স",
  "year": "4th-year",
  "yearLabel": "4th Year",
  "yearLabelBn": "৪র্থ বর্ষ",
  "session": "2025",
  "title": "Honours 4th Year Examination 2025",
  "titleBn": "অনার্স ৪র্থ বর্ষ পরীক্ষা ২০২৫",
  "status": "published",
  "examType": "regular",
  "examSystem": "yearly",
  "startDate": "2027-01-10",
  "endDate": "2027-02-11",
  "examTime": "13:00",
  "examTimeLabel": "1:00 PM",
  "timezone": "Asia/Dhaka",
  "timezoneOffset": "+06:00",
  "examDurationHours": 4,
  "examCode": "2203",
  "sources": [
    {
      "label": "National University official notice (Honours 4th Year Routine 2025, exam code 2203)",
      "url": "https://www.nu.ac.bd/uploads/2025/12/08/2203_4th_year_r.pdf"
    },
    {
      "label": "National University recent notices",
      "url": "https://www.nu.ac.bd/recent-notice.php"
    }
  ],
  "lastUpdated": "2026-12-14",
  "notes": [
    {
      "text": "Exam time is 1:00 PM daily (Bangladesh time, UTC+6). The exam duration is mentioned on the question paper.",
      "textBn": "প্রতিদিন দুপুর ১:০০টায় পরীক্ষা শুরু (বাংলাদেশ সময়, UTC+6)। পরীক্ষার সময়কাল প্রশ্নপত্রে উল্লেখ থাকবে।"
    }
  ],
  "groups": ["BBA", "BSS", "BA", "BSc"],
  "departments": [
    {
      "id": "accounting",
      "name": "Accounting",
      "nameBn": "হিসাববিজ্ঞান",
      "group": "BBA",
      "exams": [
        { "date": "2027-01-10", "code": "242501", "title": "Accounting Theory", "titleBn": null },
        { "date": "2027-01-13", "code": "242503", "title": "Advanced Auditing & Professional Ethics", "titleBn": null }
      ]
    }
  ]
}
```

### Field notes

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Stable unique id. Use `<program>-<year>-<session>` (lowercase, hyphens). |
| `program` | yes | `honours`, `degree`, `masters-preliminary`, `masters-final`, `professional` (or another clear slug). Used in URL. |
| `year` | yes | `1st-year`, `2nd-year`, `3rd-year`, `4th-year`, `final`, `preliminary`, etc. Used in URL. |
| `session` | yes | The NU session label as printed (e.g. `2022`, `2025`). Used in URL. |
| `status` | yes | `published` (visible), `draft`, or `archived`. |
| `examTime` | yes | 24-hour `HH:MM` local Bangladesh time. |
| `examTimeLabel` | yes | Human label like `1:00 PM`. |
| `timezone` | yes | Use `Asia/Dhaka`. |
| `timezoneOffset` | yes | Use `+06:00`. |
| `sources` | strongly recommended | Official notice/PDF URL(s). |
| `lastUpdated` | yes | ISO date when this JSON was last verified. |
| `groups` | yes | Display/filter groups in order (e.g. `["BBA","BSS","BA","BSc"]` or `["BA","BSS","BSc","BBS"]`). |
| `departments[].id` | yes | URL-safe slug. Keep stable once published (links depend on it). |
| `departments[].exams[].date` | yes | ISO `YYYY-MM-DD`. |
| `departments[].exams[].code` | yes | Exam code as printed on the routine (string). |
| `departments[].exams[].title` | optional | Paper name. If omitted/null, the UI falls back to department name. Only add when verified. |

---

## 5) Naming / ID conventions

Use lowercase kebab-case for IDs/slugs:

- `honours` + `4th-year` + `2025` => `honours-4th-year-2025`
- Department ids: `accounting`, `finance-banking`, `islamic-history-culture`

Common program/year values:

| Program | `program` | Example years |
|---|---|---|
| Honours | `honours` | `1st-year`, `2nd-year`, `3rd-year`, `4th-year` |
| Degree (Pass) | `degree` | `1st-year`, `2nd-year`, `3rd-year` |
| Masters Preliminary | `masters-preliminary` | `preliminary` |
| Masters Final | `masters-final` | `final` / `part-1` / `part-2` (as applicable) |
| Professional | `professional` | depends on course |

If NU uses a different label, prefer the label that appears on the official notice and keep the URL slug simple and stable.

---

## 6) How to extract from a PDF/image (for the agent)

When the user provides a routine PDF/image:

1. **Read the header**: program name, year/part, session, exam code, exam start time, exam start date, notice date, memo number.
2. **Read the table**: for each row capture the date, day, subject code(s), and subject name(s).
3. **Map to departments**:
   - Use `src/data/subjects/honours-catalog.json` (or the relevant catalog) as the first reference.
   - Confirm the mapping from the code prefix/number and the subject name printed on the routine.
   - If a code is ambiguous, verify against the official syllabus/notice.
4. **Handle combined rows**: some routines list multiple subjects/codes in one row (shared exam day). Create one exam entry per department; keep the correct code for that department.
5. **Handle gaps/notes**: if practical/viva dates are "to be announced", do not invent dates. Mention it in `notes`.
6. **Set `sources`**: include the official PDF URL and the NU notice page URL.
7. **Set `lastUpdated`** to the date you verified the data.
8. **Don't guess**: if a paper title is not verified, leave `title` as `null`.

### Validation checklist (before committing)

- [ ] Every `date` is a real ISO date and matches the day-of-week on the notice.
- [ ] Every `code` matches the notice exactly (including slashes like `241117/241119` when present).
- [ ] Department `id` is stable, lowercase, hyphenated.
- [ ] No duplicate department ids within a routine.
- [ ] `groups` contains every group used by departments.
- [ ] `startDate`/`endDate` match the earliest/latest exam dates.
- [ ] Source URL points to the official NU notice/PDF.
- [ ] `npm run build` succeeds.

---

## 7) Subject code reference (Honours)

Honours subject codes follow a consistent pattern (verified against the Honours 4th Year 2025 routine and NU syllabuses):

- The **first digit** indicates the year: `1` = 1st year, `2` = 2nd year, `3` = 3rd year, `4` = 4th year.
- The **next two digits** identify the subject/department (e.g. `25` = Accounting, `10` = Bangla).
- The **last digits** identify the paper within the year/subject.

Examples (Accounting, subject 25):
- 1st year: `212501`, `212503`, ...
- 2nd year: `222501`, `222503`, ...
- 3rd year: `232501`, `232503`, ...
- 4th year: `242501`, `242503`, ...

The full 4th-year mapping (from the official 2025 routine) is recorded in `src/data/subjects/honours-catalog.json`.

> **Important:** Always confirm against the official notice for the specific session. Codes/patterns are stable in practice, but the official routine/notice is the final authority.

---

## 8) Changing the featured routine (home page)

Edit `src/data/site.ts`:

```ts
featuredRoutineId: 'honours-4th-year-2025',
```

Set it to the `id` of the routine you want on the home page.

---

## 9) Deploy (Cloudflare)

This project builds to static files (`dist/`).

### Cloudflare Pages (dashboard)
- Build command: `npm run build`
- Build output directory: `dist`
- Node version: 22+

### CLI (Wrangler)
```bash
npm install
npm run build
npx wrangler deploy
```

`wrangler.jsonc` is included for static asset deployment.

Set the production site URL via env when building if needed:
```bash
SITE=https://your-domain.example npm run build
```

`robots.txt` is generated dynamically from the configured `SITE`/`site` URL, so no manual robots edit is needed when `SITE` is set correctly. Update `public/llms.txt` if you want the domain/reference there to match a custom domain.

---

## 10) Useful commands

```bash
npm install          # install deps
npm run dev          # local dev server
npm run build        # production build (static)
npm run preview      # preview the build
npm run check        # Astro/TypeScript check
```
