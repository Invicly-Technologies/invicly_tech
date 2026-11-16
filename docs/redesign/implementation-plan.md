# Redesign implementation plan

Strategy: redesigned pages move from `src/app/(site)` into `src/app/(brand)` one at a time. URLs never change. The `(brand)` layout wraps pages in `.ivx`, which scopes the new tokens (see `src/app/globals.css`), so Learn and Blog stay untouched until their own phase.

- Brand components: `src/components/brand/` (BrandHeader, BrandFooter, home sections)
- Tokens: `--color-iv-*` in `@theme`, semantic aliases (`--brand-primary`, `--text-primary`, …) on `.ivx`
- Fonts: Manrope (display), Inter (UI/body), JetBrains Mono (labels/code)
- Product imagery: `public/products/*.webp`, cropped from each product's live public website

## Progress tracker
| Task | Module | Status | Verification | Remaining |
|---|---|---|---|---|
| Vector logo set | Brand | Done | Visual review approved | — |
| Design tokens + fonts + light/dark theme | Design system | Done (corporate scope) | tsc, screenshots in dark | Light theme re-check after toggle |
| Header / mobile nav / footer | Corporate | Done | Desktop + 390px screenshots | Keyboard pass with screen reader |
| Homepage (10 sections) | Corporate | Done | Desktop + mobile screenshots, tsc | Article thumbnails use old OG style |
| Services, Products, 4 product pages, About, Contact | Corporate | Done | All return 200; screenshots; contact API test with budget field | Per-service detail pages (`/services/[slug]`) not built: need service-specific copy |
| Contact budget field | Corporate | Done | API accepted and logged budget | Verify SMTP delivery in production |
| Legal pages | Corporate | Blocked | — | Needs legal text |
| Learn redesign | Learn | Not started | — | Must keep auth/plans/notes intact |
| Blog redesign + OG images | Blog | Not started | — | — |
| QA, a11y, SEO, deploy | All | Not started | — | — |
