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
| Design tokens + fonts | Design system | Done (corporate scope) | tsc, visual | Dark mode for corporate pages |
| Header / mobile nav / footer | Corporate | Done | Desktop + 390px screenshots | Keyboard pass with screen reader |
| Homepage (10 sections) | Corporate | Prototype | Desktop + mobile screenshots, tsc | Review; article thumbnails use old OG style |
| About, Services, service pages, Products, product pages, Contact | Corporate | Not started | — | Service detail pages are new routes |
| Legal pages | Corporate | Blocked | — | Needs legal text |
| Learn redesign | Learn | Not started | — | Must keep auth/plans/notes intact |
| Blog redesign + OG images | Blog | Not started | — | — |
| QA, a11y, SEO, deploy | All | Not started | — | — |
