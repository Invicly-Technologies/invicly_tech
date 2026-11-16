# New wording to review

Everything below was written during the redesign. Text not listed here was kept from the existing site (`src/data/site.ts`, `services.ts`, `products.ts`). Edit the file named in each section.

## Homepage — `src/components/brand/home.tsx`, `src/data/site.ts`
- Hero label: "Invicly Technologies — products & engineering" (headline, subtext and CTAs are from the brief)
- Intro: "Invicly is a product-led software company. We design, build and run our own products, and we bring the same standards to the software we build for clients."
- Pillar A: "Websites, mobile and desktop apps, cloud and Linux servers, automation and support. Fixed projects, retainers or consulting hours."
- Pillar B: "Flow, Spendly, Kivo and Unreel. Products we use, maintain and improve ourselves, release after release."
- Capabilities heading: "What we build for businesses."
- Capability group descriptions (`capabilityGroups` in `site.ts`):
  - Digital Experiences: "Websites, web apps and Android apps that load fast, work offline where it matters and are pleasant to use every day."
  - Software Engineering: "Desktop software for Windows and Linux, and the ongoing engineering that keeps shipped software healthy."
  - Cloud & Infrastructure: "Cloud accounts and Linux servers set up properly: secured, monitored, backed up and with costs you can predict."
  - Technology & Automation: "Connect the tools you already use, remove repetitive work and get straight technical advice before you spend."
- Products: "Products we build and run ourselves." / "Four independent products, each with its own audience, brand and release cycle. They keep our engineering honest."
- Approach one-liners: "Understand the problem and identify the opportunity." / "Design, engineer, test and deliver." / "Launch, support and continuously improve."
- Why Invicly:
  - Product-minded engineering: "We ship and maintain four products of our own, so we build client work the way we build for ourselves."
  - Direct communication: "You talk to the engineers doing the work, not an account manager."
  - Technical ownership: "You get a clear scope, timeline and price before work starts, and one team owns it from build to support."
  - Practical solutions: "Straight advice on what to build, what to buy and what to skip."
  - Long-term support: "We host, update and monitor what we build, and stay around after it ships."
- Insights: "611 visual engineering guides, written for people who build software."

## Services — `src/app/(brand)/services/page.tsx`
- "We build software the way we build our own products." + two paragraphs ("We run Flow, Spendly, Kivo and Unreel ourselves…", "Client work gets the same treatment…")
- "Tools we work with." / "How a project runs." / "Most chosen" label on Monthly retainer (the old site highlighted it)
- FAQ: five questions; answers are rephrased from existing site text.

## Service pages — `src/data/serviceDetails.ts`
All of it is new: a problem statement, an approach paragraph and two questions for each of the eight services. Please check especially:
- Mobile: "Do you build for iOS? Our focus is Android."
- Consulting: "Will you push us to hire you for the build? No…"
- Automation: "Automations we build report failures…"
- Servers: "Automated backups go to a separate location…"

## Products — `src/app/(brand)/products/page.tsx`
- "Each product starts with a problem we have ourselves. We build it, use it every day and keep improving it. Each one does one job well, and has its own name, look and audience."
- Product pages: "An Invicly product" label, "More from Invicly".

## About — `src/app/(brand)/about/page.tsx`
- "One company, two kinds of work."
- Philosophy: "Building our own products keeps us honest. We live with the decisions we make, so we make them carefully, and we bring that same care to every client project."

## Contact — `src/components/forms/ContactForm.tsx`
- Label "Email" → "Business email"
- Footnote: "Your message goes straight to our inbox and is only used to reply to you. We never share your details."

## 404 — `src/app/not-found.tsx`
- "The link may be old or mistyped. One of these should get you back on track."

## Legal — `src/app/(brand)/privacy-policy/page.tsx`, `src/app/(brand)/terms/page.tsx`
Written from what the code actually does (contact form fields, Learn account data, the `il_session` cookie, browser storage, Vercel, Neon, no analytics). Have someone qualified review before relying on them. Not included: company registration details, postal address, governing law.
