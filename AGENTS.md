# Agent instructions (NU Exam Routine)

This repo is a static Astro site for National University (Bangladesh) exam routines.

## What this project is

- **Stack:** Astro (static output) + Tailwind v4 theme tokens in `src/styles/global.css`.
- **Hosting:** Cloudflare static assets (`wrangler.jsonc`), build output is `dist/`.
- **Rendering:** fully static (pre-rendered at build time). Countdown/pin/filter are client-side JS.
- **Data source of truth:** JSON routine files in `src/data/routines/`.

## Key files

- `src/data/routines/*.json` - routine data (one file per routine). This is what you add/update.
- `src/data/subjects/*.json` - reference subject/department catalogs (verify before using).
- `src/data/site.ts` - site config (featured routine, site URL default, author).
- `src/components/RoutineView.astro` - main routine UI.
- `src/pages/` - Astro routes (home, routine page, per-department page, OG image endpoint).
- `src/scripts/routine-page.js` - client-side countdown/filter/pin/share logic.
- `src/styles/global.css` - single theme file (design tokens + component styles).
- `.agents/add-routine.md` - step-by-step workflow for adding a new routine from a PDF/image/notice.

## When adding/updating a routine

Read and follow `.agents/add-routine.md`.

Non-negotiables:
- Verify against the official National University notice/PDF (https://www.nu.ac.bd/recent-notice.php).
- Do not invent exam dates, codes, or subject mappings.
- Use ISO dates (`YYYY-MM-DD`) and keep department IDs stable (kebab-case).
- If a paper title is not verified, leave `title` as `null`.
- Set `sources` and `lastUpdated`.

## Commands

```bash
npm install
npm run dev      # local dev
npm run build    # static build (dist/)
npm run preview  # preview dist
npm run check    # astro/ts check
```

## URL structure

- `/` - home
- `/routine/{program}/{year}/{session}/` - routine page
- `/routine/{program}/{year}/{session}/{department}/` - department page (shareable)
- `?dept={department}` also works for deep links.

## Notes

- Keep changes static-site compatible unless SSR is intentionally introduced.
- `robots.txt` is generated from the configured site URL (`src/pages/robots.txt.ts`).
- For custom domains, build with `SITE=https://your-domain`.
