import Image from "next/image";
import Link from "next/link";
import { capabilityGroups, process, site } from "@/data/site";
import { services } from "@/data/services";
import { products, type ProductSlug } from "@/data/products";
import { shots } from "@/data/productShots";
import { countWord, getVisibleProducts, listNames } from "@/lib/product-visibility";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
import { posts, postHref, BLOG_PUBLISHED } from "@/data/learn/blog";

const P = Object.fromEntries(products.map((p) => [p.slug, p])) as Record<ProductSlug, (typeof products)[number]>;

const Arrow = () => (
  <span aria-hidden="true" className="iv-arrow">
    →
  </span>
);

/* Mark geometry from scripts/brand/build-logos.py (318 x 428 units). */
function ModularMark() {
  return (
    <svg viewBox="-60 -40 438 508" className="h-auto w-full">
      <defs>
        <pattern id="iv-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="var(--color-iv-line)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="-60" y="-40" width="438" height="508" fill="url(#iv-grid)" />
      <line x1="-60" y1="214" x2="378" y2="214" stroke="var(--color-iv-line-strong)" strokeDasharray="4 6" />
      <line x1="159" y1="-40" x2="159" y2="468" stroke="var(--color-iv-line-strong)" strokeDasharray="4 6" />
      <path className="iv-mark-a" d="M0,93 L163.2,0 L295,0 L295,37.9 L0,206 Z" fill="var(--color-iv-ink)" />
      <path className="iv-mark-b" d="M83,192.7 L235,106.1 L235,235.3 L83,322 Z" fill="var(--color-iv-accent)" />
      <path className="iv-mark-c" d="M318,335 L154.8,428 L23,428 L23,390.1 L318,222 Z" fill="var(--color-iv-ink)" />
    </svg>
  );
}

/* 2 — Hero */
export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-iv-line">
      <div className="iv-wrap grid gap-14 pb-16 pt-14 md:pt-20 lg:grid-cols-12 lg:gap-8 lg:pb-24 lg:pt-24">
        <div className="lg:col-span-6 lg:pt-6">
          <p className="iv-label">Invicly Technologies — products & engineering</p>
          <h1 className="iv-display mt-6 max-w-[13ch]">
            Think beyond the ordinary. <span className="text-iv-forest">Build what matters.</span>
          </h1>
          <p className="iv-lead mt-7 max-w-[46ch]">
            We create thoughtful digital products and engineer reliable technology solutions for businesses.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="#work" className="iv-btn iv-btn-primary">
              Explore our work <Arrow />
            </Link>
            <Link href="/contact/" className="iv-btn iv-btn-secondary">
              Build with us
            </Link>
          </div>
        </div>

        {/* The Modular I, drawn large on a construction grid. */}
        <div className="hidden lg:col-span-5 lg:col-start-8 lg:block" aria-hidden="true">
          <ModularMark />
        </div>
      </div>
    </section>
  );
}

/* 3 — Company introduction */
export async function Intro() {
  const visible = await getVisibleProducts();
  return (
    <section className="iv-section">
      <div className="iv-wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="iv-h2 max-w-[12ch]">Technology built with purpose.</h2>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <p className="iv-lead">
            Invicly is a product-led software company. We design, build and run our own products, and we bring the same
            standards to the software we build for clients.
          </p>
          <dl className="mt-12 grid gap-10 border-t border-iv-line pt-10 sm:grid-cols-2">
            <div>
              <dt className="iv-label">A — For businesses</dt>
              <dd className="mt-3">
                <p className="font-[family-name:var(--font-iv-display)] text-xl font-semibold">Technology for businesses</p>
                <p className="mt-2 text-[15px] leading-relaxed text-iv-text2">
                  Websites, mobile and desktop apps, cloud and Linux servers, automation and support. Fixed projects, retainers or consulting hours.
                </p>
              </dd>
            </div>
            <div>
              <dt className="iv-label">B — Our own</dt>
              <dd className="mt-3">
                <p className="font-[family-name:var(--font-iv-display)] text-xl font-semibold">Independent digital products</p>
                <p className="mt-2 text-[15px] leading-relaxed text-iv-text2">
                  {visible.length > 0 ? `${listNames(visible)}. ` : ""}Products we use, maintain and improve ourselves, release after release.
                </p>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

/* 4 — Capabilities: an index, not a card grid */
export function Capabilities() {
  const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
  return (
    <section className="iv-section bg-iv-stone" aria-labelledby="cap-h">
      <div className="iv-wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <h2 id="cap-h" className="iv-h2 max-w-[16ch]">What we build for businesses.</h2>
          <Link href="/services/" className="iv-link shrink-0">
            All services <Arrow />
          </Link>
        </div>
        <ol className="mt-14 border-t border-iv-ink">
          {capabilityGroups.map((g, i) => {
            const items = g.services.map((s) => bySlug[s]);
            const tags = [...new Set(items.flatMap((s) => s.tags))].slice(0, 5);
            return (
              <li key={g.key} className="iv-reveal grid gap-6 border-b border-iv-line-strong py-10 md:grid-cols-12 md:gap-8">
                <p className="font-mono text-[13px] text-iv-muted md:col-span-1">0{i + 1}</p>
                <div className="md:col-span-4">
                  <h3 className="iv-h3">{g.name}</h3>
                  <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-iv-text2">{g.body}</p>
                </div>
                <ul className="space-y-3 md:col-span-4">
                  {items.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/services/${s.slug}/`} className="group flex items-baseline justify-between gap-4 border-b border-iv-line pb-3 hover:border-iv-ink">
                        <span>
                          <span className="font-semibold">{s.title}</span>
                          <span className="mt-1 block text-[14px] text-iv-text2">{s.short}</span>
                        </span>
                        <Arrow />
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-wrap content-start gap-2 md:col-span-3" aria-label={`${g.name} technologies`}>
                  {tags.map((t) => (
                    <li key={t} className="rounded border border-iv-line-strong px-2 py-1 font-mono text-[12px] text-iv-text2">
                      {t}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function ProductMeta({ slug, dark = false }: { slug: ProductSlug; dark?: boolean }) {
  const p = P[slug];
  return (
    <div className={`mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t pt-6 text-[14px] ${dark ? "border-white/15 text-white/70" : "border-iv-line text-iv-text2"}`}>
      <p>
        <span className={`iv-label block ${dark ? "!text-white/50" : ""}`}>Platforms</span>
        {p.platformLabel}
      </p>
      <p>
        <span className={`iv-label block ${dark ? "!text-white/50" : ""}`}>Status</span>
        {p.status}
      </p>
    </div>
  );
}

function ProductLinks({ slug, dark = false }: { slug: ProductSlug; dark?: boolean }) {
  const p = P[slug];
  return (
    <div className="mt-8 flex flex-wrap items-center gap-5">
      <Link href={`/products/${slug}/`} className={`iv-btn ${dark ? "iv-btn-onDark" : "iv-btn-primary"}`}>
        About {p.name} <Arrow />
      </Link>
      <a href={p.url} target="_blank" rel="noopener" className={dark ? "iv-link !text-white !decoration-white/40" : "iv-link"}>
        Visit {p.url.replace(/^https:\/\//, "").replace(/\/$/, "")} <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}

function ProductName({ slug, dark = false }: { slug: ProductSlug; dark?: boolean }) {
  const p = P[slug];
  return (
    <p className={`flex items-center gap-2.5 font-mono text-[12px] uppercase tracking-[0.08em] ${dark ? "text-white/60" : "text-iv-muted"}`}>
      <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: p.accent }} />
      {p.name} · {p.category}
    </p>
  );
}

/* 5 — Product showcase: each product gets its own composition */
export async function Products() {
  const visible = await getVisibleProducts();
  if (visible.length === 0) return null;
  const show = new Set(visible.map((p) => p.slug));
  const n = visible.length;
  return (
    <section id="work" className="scroll-mt-20" aria-labelledby="work-h">
      <div className="iv-wrap iv-section !pb-12">
        <div className="grid gap-6 lg:grid-cols-12">
          <h2 id="work-h" className="iv-h2 lg:col-span-6">{n === 1 ? "A product we build and run ourselves." : "Products we build and run ourselves."}</h2>
          <p className="iv-lead lg:col-span-5 lg:col-start-8 lg:self-end">
            {n === 1
              ? "An independent product with its own audience, brand and release cycle. It keeps our engineering honest."
              : `${cap(countWord(n))} independent products, each with its own audience, brand and release cycle. They keep our engineering honest.`}
          </p>
        </div>
      </div>

      {/* Flow — wide, dark, screenshot-led */}
      {show.has("flow") && (
      <article className="bg-iv-night text-white" aria-labelledby="p-flow">
        <div className="iv-wrap grid gap-12 py-16 md:py-24 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <ProductName slug="flow" dark />
            <h3 id="p-flow" className="iv-h2 mt-5 !text-white">{P.flow.tagline}</h3>
            <p className="mt-5 text-[16px] leading-relaxed text-white/70">{P.flow.listText}</p>
            <ProductMeta slug="flow" dark />
            <ProductLinks slug="flow" dark />
          </div>
          <figure className="iv-zoom overflow-hidden rounded-[10px] border border-white/10 lg:col-span-8">
            <Image src={shots.flow.src} alt={shots.flow.alt} width={shots.flow.w} height={shots.flow.h} sizes="(min-width:1024px) 800px, 100vw" className="h-auto w-full" />
          </figure>
        </div>
      </article>
      )}

      {/* Spendly and Kivo — paired, offset */}
      {(show.has("spendly") || show.has("kivo")) && (
      <div className="iv-wrap grid gap-16 py-16 md:py-24 lg:grid-cols-12 lg:gap-8">
        {show.has("spendly") && (
        <article className="iv-reveal iv-zoom lg:col-span-6" aria-labelledby="p-spendly">
          <div className="flex justify-center rounded-[10px] border border-iv-line bg-[#F5F7F9] px-8 py-10 md:px-16">
            <Image src={shots.spendly.src} alt={shots.spendly.alt} width={shots.spendly.w} height={shots.spendly.h} sizes="(min-width:1024px) 420px, 80vw" className="h-auto w-full max-w-[380px]" />
          </div>
          <div className="mt-8 max-w-[52ch]">
            <ProductName slug="spendly" />
            <h3 id="p-spendly" className="iv-h3 mt-4">{P.spendly.tagline}</h3>
            <p className="mt-3 text-[15.5px] leading-relaxed text-iv-text2">{P.spendly.cardText}</p>
            <ProductMeta slug="spendly" />
            <ProductLinks slug="spendly" />
          </div>
        </article>
        )}
        {show.has("kivo") && (
        <article className={`iv-reveal iv-zoom lg:col-span-6 ${show.has("spendly") ? "lg:mt-40" : ""}`} aria-labelledby="p-kivo">
          <div className="rounded-[10px] border border-iv-line bg-white p-6 md:p-10">
            <Image src={shots.kivo.src} alt={shots.kivo.alt} width={shots.kivo.w} height={shots.kivo.h} sizes="(min-width:1024px) 520px, 90vw" className="h-auto w-full" />
          </div>
          <div className="mt-8 max-w-[52ch]">
            <ProductName slug="kivo" />
            <h3 id="p-kivo" className="iv-h3 mt-4">{P.kivo.tagline}</h3>
            <p className="mt-3 text-[15.5px] leading-relaxed text-iv-text2">{P.kivo.cardText}</p>
            <ProductMeta slug="kivo" />
            <ProductLinks slug="kivo" />
          </div>
        </article>
        )}
      </div>
      )}

      {/* Unreel — phone-led, text first */}
      {show.has("unreel") && (
      <article className="iv-reveal border-y border-iv-line bg-iv-stone" aria-labelledby="p-unreel">
        <div className="iv-wrap grid gap-12 py-16 md:grid-cols-12 md:items-center md:py-20">
          <div className="md:col-span-6 lg:col-span-5">
            <ProductName slug="unreel" />
            <h3 id="p-unreel" className="iv-h2 mt-5">{P.unreel.tagline}</h3>
            <p className="iv-lead mt-5">{P.unreel.heroText}</p>
            <ProductMeta slug="unreel" />
            <ProductLinks slug="unreel" />
          </div>
          <figure className="iv-zoom overflow-hidden rounded-[10px] bg-[#F8F7F4] px-6 pt-6 md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-8">
            <Image src={shots.unreel.src} alt={shots.unreel.alt} width={shots.unreel.w} height={shots.unreel.h} sizes="(min-width:768px) 380px, 80vw" className="mx-auto h-auto w-full max-w-[360px]" />
          </figure>
        </div>
      </article>
      )}
    </section>
  );
}

/* 6 — Approach */
export function Approach() {
  const lines = [
    "Understand the problem and identify the opportunity.",
    "Design, engineer, test and deliver.",
    "Launch, support and continuously improve.",
  ];
  return (
    <section className="iv-section" aria-labelledby="ap-h">
      <div className="iv-wrap">
        <h2 id="ap-h" className="iv-label">Our approach</h2>
        <ol className="mt-10 grid border-t border-iv-ink md:grid-cols-3">
          {process.map((s, i) => (
            <li key={s.title} className={`border-b border-iv-line py-10 md:border-b-0 md:py-12 ${i ? "md:border-l md:pl-8" : "md:pr-8"}`}>
              <p className="font-mono text-[13px] text-iv-muted">0{i + 1}</p>
              <p className={`mt-4 font-[family-name:var(--font-iv-display)] text-[clamp(2.5rem,5vw,4rem)] iv-word font-extrabold uppercase leading-none tracking-[-0.03em] ${i === 2 ? "text-iv-forest" : ""}`}>
                {s.title}.
              </p>
              <p className="mt-6 font-semibold">{lines[i]}</p>
              <p className="mt-2 max-w-[38ch] text-[15px] leading-relaxed text-iv-text2">{s.about}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* 7 — Why Invicly: each point is backed by something checkable */
export async function Why() {
  const visible = await getVisibleProducts();
  const n = visible.length;
  const items = [
    {
      t: "Product-minded engineering",
      b: `We ship and maintain ${n === 1 ? "a product" : n === 0 ? "products" : `${countWord(n)} products`} of our own, so we build client work the way we build for ourselves.`,
      e: n > 0 ? visible.map((p) => p.name).join(" · ") : "Our own products",
    },
    { t: "Direct communication", b: "You talk to the engineers doing the work, not an account manager.", e: `Replies ${site.replyTime.toLowerCase()}` },
    { t: "Technical ownership", b: "You get a clear scope, timeline and price before work starts, and one team owns it from build to support.", e: "Fixed project · retainer · hours" },
    { t: "Practical solutions", b: "Straight advice on what to build, what to buy and what to skip.", e: "IT consulting" },
    { t: "Long-term support", b: "We host, update and monitor what we build, and stay around after it ships.", e: "Support and maintenance" },
  ];
  return (
    <section className="iv-section border-t border-iv-line bg-iv-stone" aria-labelledby="why-h">
      <div className="iv-wrap grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="why-h" className="iv-h2 lg:sticky lg:top-28">Why work with Invicly.</h2>
        </div>
        <ul className="lg:col-span-7 lg:col-start-6">
          {items.map((it) => (
            <li key={it.t} className="iv-reveal grid gap-2 border-t border-iv-line-strong py-7 sm:grid-cols-[1fr_auto] sm:gap-8">
              <div>
                <h3 className="text-[19px] font-bold">{it.t}</h3>
                <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-iv-text2">{it.b}</p>
              </div>
              <p className="font-mono text-[12px] text-iv-muted sm:pt-1 sm:text-right">{it.e}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 8 — Insights */
export function Insights() {
  const picks = ["system-design", "devops-with-python", "frontend-react-nextjs"]
    .map((s) => posts.find((p) => p.pathSlug === s))
    .filter((p): p is (typeof posts)[number] => Boolean(p));
  const date = new Date(`${BLOG_PUBLISHED}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return (
    <section className="iv-section" aria-labelledby="ins-h">
      <div className="iv-wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 id="ins-h" className="iv-h2">Insights.</h2>
            <p className="iv-lead mt-4 max-w-[52ch]">{posts.length} visual engineering guides, written for people who build software.</p>
          </div>
          <Link href="/blog/" className="iv-link shrink-0">
            All articles <Arrow />
          </Link>
        </div>
        <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {picks.map((p) => (
            <li key={p.slug} className="iv-reveal">
              <Link href={postHref(p.slug)} className="group block">
                <div className="overflow-hidden rounded-[8px] border border-iv-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- generated per-article share image */}
                  <img src={`${postHref(p.slug)}og.png`} alt="" width={1200} height={630} loading="lazy" className="aspect-[1200/630] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                </div>
                <p className="mt-5 font-mono text-[12px] text-iv-muted">
                  {p.category} · {date} · {p.minutes} min read
                </p>
                <h3 className="mt-2 text-[19px] font-bold leading-snug group-hover:text-iv-forest">{p.title}</h3>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* 9 — Contact CTA */
export function ContactCta() {
  return (
    <section className="bg-iv-night text-white" aria-labelledby="cta-h">
      <div className="iv-wrap grid gap-10 py-20 md:py-28 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h2 id="cta-h" className="iv-display !text-white">
            Have an idea worth building?
          </h2>
          <p className="mt-6 text-[clamp(1.125rem,1.6vw,1.375rem)] text-white/70">Let&apos;s turn it into something useful.</p>
        </div>
        <div className="flex flex-col items-start gap-5 lg:col-span-4 lg:items-end">
          <Link href="/contact/" className="iv-btn iv-btn-onDark">
            Start a project enquiry <Arrow />
          </Link>
          <a href={`mailto:${site.email}`} className="iv-link !text-white !decoration-white/40">
            {site.email}
          </a>
        </div>
      </div>
    </section>
  );
}
