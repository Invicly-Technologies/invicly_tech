import type { Metadata } from "next";
import Link from "next/link";
import { siteOg, JsonLd, abs } from "@/lib/seo";
import { PageHero, CtaBand, Arrow } from "@/components/brand/ui";
import { ProductFrame } from "@/components/brand/ProductFrame";
import { getVisibleProducts, listNames } from "@/lib/product-visibility";

export async function generateMetadata(): Promise<Metadata> {
  const products = await getVisibleProducts();
  return {
    title: "Products",
    description: `${products.length ? `${listNames(products)}: i` : "I"}ndependent products built and run by Invicly Technologies.`,
    alternates: { canonical: "/products/" },
    openGraph: siteOg("/products/"),
  };
}

export default async function ProductsPage() {
  const products = await getVisibleProducts();
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: "Invicly products",
          itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/products/${p.slug}/`), name: p.name })),
        }}
      />
      <PageHero
        label="Products"
        title="Products built"
        accent="with purpose."
        lead="Each product starts with a problem we have ourselves. We build it, use it every day and keep improving it. Each one does one job well, and has its own name, look and audience."
      />
      <section aria-label="All products">
        {products.map((p, i) => (
          <article key={p.slug} className={`iv-reveal border-b border-iv-line ${i % 2 ? "bg-iv-stone" : ""}`} aria-labelledby={`p-${p.slug}`}>
            <div className="iv-wrap grid gap-10 py-16 md:py-24 lg:grid-cols-12 lg:items-center lg:gap-8">
              <div className={`lg:col-span-5 ${i % 2 ? "lg:order-2 lg:col-start-8" : ""}`}>
                <p className="flex items-center gap-2.5 font-mono text-[12px] uppercase tracking-[0.08em] text-iv-muted">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: p.accent }} />
                  0{i + 1} · {p.category}
                </p>
                <h2 id={`p-${p.slug}`} className="mt-5 font-[family-name:var(--font-iv-display)] text-[clamp(3rem,6vw,4.75rem)] font-extrabold leading-none tracking-[-0.04em]">
                  {p.name}
                </h2>
                <p className="iv-h3 mt-4">{p.tagline}</p>
                <p className="mt-4 max-w-[52ch] text-[15.5px] leading-relaxed text-iv-text2">{p.listText}</p>
                <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-iv-line pt-6 text-[14px]">
                  <div>
                    <dt className="iv-label">Platforms</dt>
                    <dd className="mt-1.5 text-iv-text2">{p.platformLabel}</dd>
                  </div>
                  <div>
                    <dt className="iv-label">Status</dt>
                    <dd className="mt-1.5 text-iv-text2">{p.status}</dd>
                  </div>
                </dl>
                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <Link href={`/products/${p.slug}/`} className="iv-btn iv-btn-primary">
                    Explore {p.name} <Arrow />
                  </Link>
                  <a href={p.url} target="_blank" rel="noopener" className="iv-link">
                    {p.linkLabel} <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
              <div className={`lg:col-span-7 ${i % 2 ? "lg:order-1 lg:col-start-1" : "lg:col-start-6"}`}>
                <ProductFrame slug={p.slug} priority={i === 0} />
              </div>
            </div>
          </article>
        ))}
      </section>
      <CtaBand title="Need a product built?" body="We bring the same care to software for your business.">
        <Link href="/services/" className="iv-btn iv-btn-onDark">
          See our services <Arrow />
        </Link>
      </CtaBand>
    </>
  );
}
