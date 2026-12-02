import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, products } from "@/data/products";
import { getVisibleProducts } from "@/lib/product-visibility";
import { JsonLd, abs, breadcrumbLd, organizationRef, siteOg } from "@/lib/seo";
import { Breadcrumb, CtaBand, SectionHead, Arrow } from "@/components/brand/ui";
import { ProductFrame } from "@/components/brand/ProductFrame";

type Params = { slug: string };

// Known pages are prerendered from generateStaticParams; unknown ones fall through to notFound() below.
// Not `dynamicParams = false`: with it, an admin save (revalidatePath/revalidateTag) re-rendered these pages as 404.
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getVisibleProducts()).find((v) => v.slug === slug);
  if (!p) return {};
  return {
    title: `${p.name}: ${p.tagline}`,
    description: p.listText,
    alternates: { canonical: `/products/${p.slug}/` },
    openGraph: siteOg(`/products/${p.slug}/`, { title: `${p.name} | Invicly Technologies`, description: p.tagline }),
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const visible = await getVisibleProducts();
  const p = visible.find((v) => v.slug === slug);
  // Hidden products (switched off on /admin) answer 404 like unknown ones.
  if (!p || !getProduct(slug)) notFound();
  const others = visible.filter((o) => o.slug !== p.slug);

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "SoftwareApplication",
            name: p.name,
            description: p.listText,
            url: abs(`/products/${p.slug}/`),
            applicationCategory: p.slug === "spendly" ? "FinanceApplication" : p.slug === "unreel" ? "LifestyleApplication" : "BusinessApplication",
            operatingSystem: p.platforms.join(", "),
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            publisher: organizationRef,
            ...(p.playStoreUrl ? { installUrl: p.playStoreUrl } : {}),
          },
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Products", path: "/products/" },
            { name: p.name, path: `/products/${p.slug}/` },
          ]),
        ]}
      />

      {/* Hero: the product's own name and accent, endorsed by Invicly */}
      <section className="border-b border-iv-line">
        <div className="iv-wrap pb-16 pt-12 md:pt-16 lg:pb-20">
          <Breadcrumb items={[{ href: "/", label: "Home" }, { href: "/products/", label: "Products" }, { label: p.name }]} />
          <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-6">
              <p className="flex items-center gap-2.5 font-mono text-[12px] uppercase tracking-[0.08em] text-iv-muted">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: p.accent }} />
                {p.name} · An Invicly product
              </p>
              <h1 className="iv-display mt-6">
                {p.heroLines[0]} <span className="text-iv-forest">{p.heroLines[1]}</span>
              </h1>
              <p className="iv-lead mt-7 max-w-[50ch]">{p.heroText}</p>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <a href={p.primaryCta.href} target="_blank" rel="noopener" className="iv-btn iv-btn-primary">
                  {p.primaryCta.label} <span aria-hidden="true">↗</span>
                </a>
                {p.secondaryCta && (
                  <a href={p.secondaryCta.href} target="_blank" rel="noopener" className="iv-btn iv-btn-secondary">
                    {p.secondaryCta.label}
                  </a>
                )}
              </div>
              <ul className="mt-8 flex flex-wrap gap-2" aria-label="Availability">
                {p.pills.map((x) => (
                  <li key={x} className="rounded border border-iv-line-strong px-2.5 py-1 font-mono text-[12px] text-iv-text2">
                    {x}
                  </li>
                ))}
                {p.googlePlaySoon && <li className="rounded border border-dashed border-iv-line-strong px-2.5 py-1 font-mono text-[12px] text-iv-muted">Google Play: coming soon</li>}
              </ul>
            </div>
            <div className="lg:col-span-6">
              <ProductFrame slug={p.slug} priority />
            </div>
          </div>
        </div>
      </section>

      {/* Signature workflow */}
      <section className="iv-section bg-iv-stone" aria-labelledby="hl-h">
        <div className="iv-wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="iv-label">{p.highlight.eyebrow.toLowerCase()}</p>
            <h2 id="hl-h" className="iv-h2 mt-5">{p.highlight.title}</h2>
            <p className="iv-lead mt-5">{p.highlight.body}</p>
          </div>
          <ul className="iv-reveal self-start border-t border-iv-ink lg:col-span-6 lg:col-start-7">
            {p.highlight.rows.map((r) => (
              <li key={r.token} className="grid gap-2 border-b border-iv-line-strong py-5 sm:grid-cols-[200px_1fr] sm:items-center sm:gap-6">
                <code className="font-mono text-[14px] text-iv-forest">{r.token}</code>
                <span className="text-[15.5px] text-iv-text2">{r.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Features: a numbered index */}
      <section className="iv-section" aria-labelledby="ft-h">
        <div className="iv-wrap">
          <SectionHead id="ft-h" title={`What ${p.name} does.`} />
          <ol className="mt-14 grid border-t border-iv-ink sm:grid-cols-2 lg:grid-cols-3">
            {p.features.map((f, i) => (
              <li key={f.title} className="iv-reveal border-b border-iv-line py-8 sm:pr-10">
                <p className="font-mono text-[12px] text-iv-muted">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-[19px] font-bold">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-iv-text2">{f.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Platforms */}
      <section className="iv-section border-t border-iv-line bg-iv-stone" aria-labelledby="pl-h">
        <div className="iv-wrap">
          <SectionHead id="pl-h" label={p.platformsSection.eyebrow.toLowerCase()} title={p.platformsSection.title} />
          <ul className="mt-12 border-t border-iv-ink">
            {p.platformsSection.items.map((it) => (
              <li key={it.name} className="border-b border-iv-line-strong">
                <a href={it.href} target="_blank" rel="noopener" className="group grid gap-2 py-6 sm:grid-cols-12 sm:items-center sm:gap-6">
                  <span className="font-[family-name:var(--font-iv-display)] text-2xl font-bold sm:col-span-3">{it.name}</span>
                  <span className="text-[15px] text-iv-text2 sm:col-span-6">
                    {it.body}
                    {it.soon && p.googlePlaySoon && <span className="ml-2 font-mono text-[12px] text-iv-muted">· Google Play coming soon</span>}
                  </span>
                  <span className="font-semibold group-hover:text-iv-forest sm:col-span-3 sm:text-right">
                    {it.cta} <span aria-hidden="true">↗</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Other products */}
      <section className="iv-section !pb-16" aria-labelledby="more-h">
        <div className="iv-wrap">
          <h2 id="more-h" className="iv-label">More from Invicly</h2>
          <ul className="mt-6 grid border-t border-iv-line sm:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug} className="border-b border-iv-line sm:border-b-0 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:pl-6">
                <Link href={`/products/${o.slug}/`} className="group block py-6 pr-6">
                  <span className="flex items-center gap-2 font-[family-name:var(--font-iv-display)] text-2xl font-bold">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: o.accent }} />
                    {o.name} <Arrow />
                  </span>
                  <span className="mt-1 block text-[14.5px] text-iv-text2">{o.tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand title={p.cta.title} body={p.cta.body}>
        <a href={p.cta.href} target="_blank" rel="noopener" className="iv-btn iv-btn-onDark">
          {p.cta.label} <span aria-hidden="true">↗</span>
        </a>
      </CtaBand>
    </>
  );
}
