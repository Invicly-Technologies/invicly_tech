# Existing website audit (Nov 2026)

## Stack
Next.js 15 App Router · React 19 · TypeScript · Tailwind v4 · Framer Motion · Neon Postgres (`@neondatabase/serverless`) · JWT auth (`jose`, bcrypt) · Nodemailer (SMTP) · Tiptap editor · three.js hero · Vercel (`iad1`).

## Route inventory
| Area | Routes | Notes |
|---|---|---|
| Corporate | `/`, `/about/`, `/services/` (anchors `#web #mobile #desktop #cloud #servers #support #consulting #automation`), `/products/`, `/products/[flow\|spendly\|kivo\|unreel]/`, `/contact/` | `/` moved to `(brand)` group (redesigned); others still in `(site)` |
| API | `POST /api/contact/` | Server validation, honeypot, min fill time, 5 msgs / 10 min, SMTP to `CONTACT_NOTIFY_EMAIL` |
| Learn | `/learn/`, `/learn/login`, `/signup`, `/verify`, `/forgot`, `/reset`, `/learn/dashboard/`, `/learn/paths/[slug]/`, `/learn/paths/[slug]/learn/[topic]` (redirect route), `/learn/plans/new/`, `/learn/plans/[id]/`, `/learn-export/[id]/`, `/learn/api/state`, `/learn/api/warm`, `/learn/og.png`, `/learn/paths/[slug]/og.png` | Auth required for dashboard/plans; progress also in localStorage |
| Blog | `/blog/`, `/blog/[slug]/`, `/blog/series/[path]/`, `/blog/search.json`, `/blog/rss.xml`, `/blog/[slug]/og.png` | 611 articles generated from Learn path data; no separate category/tag routes |
| SEO | `/sitemap.xml`, `/robots.txt`, `manifest`, IndexNow key | Per-page canonicals in `src/lib/seo.tsx` |

Data counts (from source): 17 learning paths, 611 topics/articles (590 with extended content).

## Findings
| Item | Status |
|---|---|
| `/brand/invicly-mark.png` referenced by JSON-LD and `LogoVisual` but missing | Broken → fixed |
| `unreel.invicly.com` returns 404; Unreel links now point to `unreel-beta.vercel.app` | Broken → fixed (switch back once the domain is live) |
| No `/privacy-policy` or `/terms` pages exist | Not implemented — needs real legal text from the company |
| Social profile URLs in `src/data/site.ts` are empty | Not implemented — footer hides them |
| No product screenshots in the repo | Fixed: real crops from each product's live site in `public/products/` |
| Blog has categories (path-level) but no category/tag/search pages | Not implemented (search is client-side on `/blog/`) |
| Contact form → email delivery | Needs verification in production (SMTP env) |
| Learn auth, plans, notes, timers | Needs verification with a DB-backed test account |
