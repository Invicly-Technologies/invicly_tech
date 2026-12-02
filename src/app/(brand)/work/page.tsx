import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { siteOg, JsonLd, abs } from "@/lib/seo";
import { PageHero, CtaBand, Arrow } from "@/components/brand/ui";
import { getVisibleShowcase, hostOf } from "@/lib/showcase";

export const metadata: Metadata = {
  title: "Our work",
  description: "Websites and apps Invicly Technologies has built for businesses, with live previews you can open.",
  alternates: { canonical: "/work/" },
  openGraph: siteOg("/work/", { title: "Our work | Invicly Technologies" }),
};

// Rendered per request (from the cached list), never at build time: the build has no database, so a prerendered
// copy would be an empty 404 until it revalidated, which showed "page not found" right after every deploy.
export const dynamic = "force-dynamic";

/** Demo and client sites, managed on /admin/work. The page returns 404 while no site is shown. */
export default async function WorkPage() {
  const items = await getVisibleShowcase();
  if (!items.length) notFound();
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: "Websites built by Invicly Technologies",
          url: abs("/work/"),
          itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: x.url })),
        }}
      />
      <PageHero
        label="Our work"
        title="Sites we have built"
        accent="for businesses."
        lead="A selection of websites and demos we designed and built. Open any of them to see it live."
      />
      <section aria-label="Sites" className="iv-wrap iv-section">
        <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2">
          {items.map((x, i) => (
            <li key={x.id} className="iv-reveal">
              <a href={x.url} target="_blank" rel="noopener" className="group block" aria-label={`${x.name}: open the live site (opens in a new tab)`}>
                <div className="overflow-hidden rounded-[10px] border border-iv-line bg-iv-stone">
                  <div aria-hidden="true" className="flex items-center gap-1.5 border-b border-iv-line px-3 py-2">
                    <span className="h-2 w-2 rounded-full bg-iv-line-strong" />
                    <span className="h-2 w-2 rounded-full bg-iv-line-strong" />
                    <span className="h-2 w-2 rounded-full bg-iv-line-strong" />
                    <span className="ml-2 truncate font-mono text-[11px] text-iv-muted">{hostOf(x.url)}</span>
                  </div>
                  {x.hasImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/work/preview/${x.id}/?v=${encodeURIComponent(x.updatedAt)}`}
                      alt={`Home page of ${x.name}`}
                      width={1280}
                      height={800}
                      loading={i < 2 ? "eager" : "lazy"}
                      className="iv-zoom aspect-[16/10] w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center px-6">
                      <span className="text-center font-[family-name:var(--font-iv-display)] text-3xl font-bold tracking-tight text-iv-text2">{x.name}</span>
                    </div>
                  )}
                </div>
              </a>
              <div className="mt-5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  {x.category && <p className="iv-label">{x.category}</p>}
                  <h2 className="iv-h3 mt-2">{x.name}</h2>
                </div>
                <a href={x.url} target="_blank" rel="noopener" className="iv-link mt-1 shrink-0 text-sm">
                  Visit <span aria-hidden="true">↗</span>
                </a>
              </div>
              {x.description && <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-iv-text2">{x.description}</p>}
            </li>
          ))}
        </ul>
      </section>
      <CtaBand title="Want a site like these?" body="Tell us about your business and we will plan it with you.">
        <Link href="/contact/" className="iv-btn iv-btn-onDark">
          Start a project <Arrow />
        </Link>
      </CtaBand>
    </>
  );
}
