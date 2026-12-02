# Invicly website: instructions for Claude

invicly.com: the Invicly Technologies company site, Invicly Learn (`/learn/`) and the blog (`/blog/`).
Next.js 15 App Router, TypeScript, Tailwind CSS v4, PostgreSQL, hosted on Google Cloud Run. README.md covers commands,
the Learn/blog content pipeline, CI and deploys; parts of it predate the redesign (it still mentions `src/app/(site)`).

## Where things live

| Area | Code |
| --- | --- |
| Company pages (home, services, products, about, contact, legal) | `src/app/(brand)/`, components in `src/components/brand/` |
| Shared brand building blocks | `src/components/brand/ui.tsx`: `PageHero`, `SectionHead`, `CtaBand`, `Breadcrumb`, `Faq`, `Arrow` |
| Header / footer | `BrandHeader.tsx`, `BrandFooter.tsx` |
| Copy and data | `src/data/site.ts` (nav: `brandNav`), `services.ts`, `products.ts`, `productShots.ts` |
| Admin (show/hide products) | `src/app/admin/`, `src/lib/admin-auth.ts`, `src/lib/product-visibility.ts` |
| Learn and blog | `src/app/learn/`, `src/app/(learn-blog)/blog/`, `src/components/learn/`, `src/lib/learn/` |
| Design tokens and brand CSS | `src/app/globals.css` (`--color-iv-*` in `@theme`; `.ivx` rules) |

`src/components/sections/`, `src/components/three/` and parts of `src/components/ui/` belong to the old
design. Don't build new pages from them.

## Design: follow the Invicly brand system

Every company-site page is rendered inside `.ivx` (the `(brand)` layout does this; standalone areas such
as `/admin` wrap themselves in `<div className="ivx">`). New UI must look like the existing brand pages.
Before designing something new, open a similar existing page and copy its structure.

- **Palette:** use the tokens only, never raw hex or Tailwind palette colours (`red-500`, `emerald-…`).
  `iv-ink` (text), `iv-paper` (page), `iv-stone` (alternate band), `iv-text2` (secondary text),
  `iv-muted`, `iv-line` / `iv-line-strong` (borders), `iv-forest` / `iv-accent` (the one brand
  colour, used sparingly), `iv-night` (dark feature bands). Alpha works: `bg-iv-forest/15`.
- **Both themes:** `html[data-theme]` switches light/dark and `.ivx` swaps the token values, so tokens
  are correct in both automatically. Check every change in both themes.
- **Fonts:** Manrope for headings (`.ivx h1–h4` get it automatically, or
  `font-[family-name:var(--font-iv-display)]`), Inter for body, JetBrains Mono for small uppercase labels.
- **Type classes:** `iv-display` (hero), `iv-h2`, `iv-h3`, `iv-lead` (intro paragraph), `iv-label`
  (mono uppercase eyebrow such as `A — For businesses`).
- **Layout:** `iv-wrap` (max 1280px, 16/32/48px gutters), `iv-section` (vertical rhythm), 12-column
  `lg:grid-cols-12` grids with offset columns, thin `border-iv-line` rules between rows. Plenty of space;
  no cards-with-shadows grids, gradients, glows or emoji.
- **Actions:** `iv-btn` + `iv-btn-primary` (main), `iv-btn-secondary` (outline), `iv-btn-onDark`
  (on `iv-night` bands); `iv-link` for inline links; append `<Arrow />` for "go" actions and `↗` for
  external links. Corners are 6px (buttons, fields) or 10px (images), never pill-shaped.
- **Forms:** `lbl` for labels, `fld` for inputs, `iv-alert` for error messages, `iv-err` for error text.
- **Motion:** only the existing classes: `iv-reveal` (rise on scroll), `iv-zoom` (image hover),
  `iv-arrow`. Respect reduced motion; no new animation libraries.
- **Images:** real product screenshots from `public/products/` via `ProductFrame` or `shots`, never mockups.
- **Headings:** the second half of a hero title goes in the `accent` prop of `PageHero` (shown in forest
  green): `title="Products built" accent="with purpose."`.

### CSS gotchas in this codebase
- `.ivx .iv-btn` (and other `.ivx` rules) are unlayered, so they beat Tailwind utilities such as `hidden`.
  Hide such elements with an important variant: `max-sm:!hidden`, `!min-h-11`.
- An element with `backdrop-filter`, `filter` or `transform` becomes the containing block for `fixed`
  children. Keep overlays and menus outside blurred or transformed parents (see `BrandHeader`).
- `html` has `overflow-x: clip`. To lock page scroll, set `overflow: hidden` on `document.documentElement`,
  not on `body`; locking `body` breaks the sticky header.

## Copy and tone

Plain, direct, specific. Short sentences, sentence case, headings end with a full stop
("Products we build and run ourselves."). Say what we do and for whom; no hype ("cutting-edge",
"revolutionary", "seamless", "leverage"). Copy lives in `src/data/*.ts` where possible.
`docs/redesign/new-copy.md` lists the wording written during the redesign.

**Never hard-code the product list in prose.** Products can be hidden on `/admin` (Kivo currently is).
In server components, use `getVisibleProducts()`, `listNames()` and `countWord()` from
`src/lib/product-visibility.ts` for lists like "Flow, Spendly and Unreel" or counts like "three products".
New product mentions must disappear when the product is hidden. Hidden product pages must return 404.

## Mobile is a requirement

The site is used mostly on phones. Every UI change must work at 360px and 390px wide, in landscape
(844×390) and in both themes: no horizontal scroll, tap targets at least 44px (`min-h-11`), menus that
scroll when they don't fit. Verify with real screenshots (Playwright with the installed Chrome:
`chromium.launch({ channel: "chrome" })`, viewport 390×844, `isMobile: true`), not by reading the code.

## Before you finish a change

1. `npm run lint` (type check) and `npm test` pass. CI (`.github/workflows/ci.yml`) runs these, the content check and a build on every push, and deploys `main` to production when all pass.
2. `npm run build` passes for anything touching routes, data loading, metadata or the sitemap.
3. Look at the changed pages at phone and desktop width, light and dark.
4. If you edit Learn/blog content, run `npm run content:check`.

## Data, secrets and environment

- Environment variables are listed in `.env.example`. Never commit `.env*` files or the `deployed-envs/`
  folder (it holds production secrets and is excluded via `.git/info/exclude`).
- The admin password is stored only as a bcrypt hash (`ADMIN_PASSWORD_HASH`, base64). Never write a
  plain password into code, docs, commits or env files.
- `DATABASE_URL` in `.env.local` may point at the production Neon database. Ask before running anything
  that changes or deletes existing data.
- Pages under `(brand)` are static with `revalidate = 60`. Server code that reads the database at build
  time must fall back cleanly when `DATABASE_URL` is missing.

## Git

- Commit as `Invicly <inviclytech@gmail.com>` with no co-author lines. The SSH remote alias is `github-invicly`.
- The redesign lives on `brand/modular-i-logo`, which is ahead of `main`. Check which branch holds the
  newest work before starting (`git log --oneline main..HEAD`).
- Commit messages: a short imperative subject saying what changed for the user, then a body explaining why.
- Don't push, merge or deploy without being asked.
