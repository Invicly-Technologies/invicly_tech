import type { Metadata } from "next";
import { getVisibleProducts, listNames } from "@/lib/product-visibility";
import Link from "next/link";
import { engagements, services } from "@/data/services";
import { capabilityGroups, process, site } from "@/data/site";
import { JsonLd, abs, organizationRef, siteOg } from "@/lib/seo";
import { PageHero, SectionHead, CtaBand, Faq, Arrow } from "@/components/brand/ui";

export const metadata: Metadata = {
  title: "Services",
  description: "Website development, Android apps, Windows and Linux software, cloud management, Linux servers, support, IT consulting and automation from Invicly Technologies.",
  alternates: { canonical: "/services/" },
  openGraph: siteOg("/services/"),
};

const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
const allTags = [...new Set(services.flatMap((s) => s.tags))];

export default async function ServicesPage() {
  const own = listNames(await getVisibleProducts());
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: "Invicly Technologies services",
          itemListElement: services.map((sv, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "Service", name: sv.title, description: sv.summary, provider: organizationRef, areaServed: "Worldwide", url: abs(`/services/${sv.slug}/`) },
          })),
        }}
      />
      <PageHero
        label="Services"
        title="Build it. Run it."
        accent="Keep it running."
        lead="One team for websites, apps, servers and cloud. You talk to the people who write the code and manage the servers."
      >
        <Link href="/contact/" className="iv-btn iv-btn-primary">
          Request a quote <Arrow />
        </Link>
        <a href={`mailto:${site.email}`} className="iv-btn iv-btn-secondary">
          {site.email}
        </a>
      </PageHero>

      <nav aria-label="Capability areas" className="border-b border-iv-line">
        <ul className="iv-wrap grid grid-cols-2 md:grid-cols-4">
          {capabilityGroups.map((g, i) => (
            <li key={g.key} className={`border-iv-line ${i % 2 ? "border-l" : ""} ${i === 2 ? "md:border-l" : ""}`}>
              <a href={`#${g.key}`} className="flex min-h-20 items-center gap-3 px-4 py-5 text-[15px] font-semibold hover:text-iv-forest md:px-6">
                <span className="font-mono text-[12px] text-iv-muted">0{i + 1}</span>
                {g.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section className="iv-section">
        <div className="iv-wrap grid gap-10 lg:grid-cols-12">
          <h2 className="iv-h2 lg:col-span-5">We build software the way we build our own products.</h2>
          <div className="iv-lead space-y-5 lg:col-span-6 lg:col-start-7">
            <p>We run {own || "our own products"} ourselves, so we know what it takes to keep software working after launch: updates, monitoring, backups and real support.</p>
            <p>Client work gets the same treatment. A clear scope before we start, working software early and often, and the same team looking after it once it ships.</p>
          </div>
        </div>
      </section>

      {capabilityGroups.map((g, gi) => (
        <section key={g.key} id={g.key} className={`scroll-mt-20 border-t border-iv-line ${gi % 2 ? "" : "bg-iv-stone"}`} aria-labelledby={`${g.key}-h`}>
          <div className="iv-wrap grid gap-10 py-16 md:py-24 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <p className="font-mono text-[13px] text-iv-muted">0{gi + 1}</p>
                <h2 id={`${g.key}-h`} className="iv-h2 mt-4">{g.name}</h2>
                <p className="mt-5 max-w-[40ch] text-[15.5px] leading-relaxed text-iv-text2">{g.body}</p>
              </div>
            </div>
            <div className="space-y-12 lg:col-span-7 lg:col-start-6">
              {g.services.map((slug) => {
                const s = bySlug[slug];
                return (
                  <article key={slug} className="iv-reveal border-t border-iv-ink pt-8">
                    <h3 id={s.slug} className="iv-h3 scroll-mt-28">
                      <Link href={`/services/${s.slug}/`} className="hover:text-iv-forest">
                        {s.title} <Arrow />
                      </Link>
                    </h3>
                    <p className="mt-3 text-[16.5px] leading-relaxed text-iv-text2">{s.summary}</p>
                    <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_auto]">
                      <ul className="space-y-2.5">
                        {s.points.map((pt) => (
                          <li key={pt} className="flex gap-3 text-[15px]">
                            <span aria-hidden="true" className="mt-[9px] h-[5px] w-[5px] shrink-0 bg-iv-forest" />
                            {pt}
                          </li>
                        ))}
                      </ul>
                      <ul className="flex flex-wrap content-start gap-2 sm:max-w-[220px] sm:justify-end" aria-label={`${s.title} technologies`}>
                        {s.tags.map((t) => (
                          <li key={t} className="rounded border border-iv-line-strong px-2 py-1 font-mono text-[12px] text-iv-text2">
                            {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ))}

      <section className="iv-section bg-iv-night text-white" aria-labelledby="tech-h">
        <div className="iv-wrap grid gap-10 lg:grid-cols-12">
          <h2 id="tech-h" className="iv-h2 !text-white lg:col-span-4">Tools we work with.</h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-4 lg:col-span-8">
            {allTags.map((t) => (
              <li key={t} className="font-[family-name:var(--font-iv-display)] text-[clamp(1.25rem,2.4vw,2rem)] font-semibold text-white/80">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="iv-section" aria-labelledby="eng-h">
        <div className="iv-wrap">
          <SectionHead id="eng-h" title="Pick how you want to work." lead="No fixed price list. You get a quote after a short call." />
          <ul className="mt-14 grid border-t border-iv-ink md:grid-cols-3">
            {engagements.map((e, i) => (
              <li key={e.title} className={`iv-reveal border-b border-iv-line py-8 md:border-b-0 md:py-10 ${i ? "md:border-l md:pl-8" : "md:pr-8"}`}>
                {e.featured && <p className="iv-label !text-iv-forest">Most chosen</p>}
                <h3 className={`iv-h3 ${e.featured ? "mt-3" : ""}`}>{e.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-iv-text2">{e.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="iv-section border-t border-iv-line bg-iv-stone" aria-labelledby="proc-h">
        <div className="iv-wrap">
          <SectionHead id="proc-h" title="How a project runs." />
          <ol className="mt-14 grid gap-px overflow-hidden border border-iv-line-strong bg-iv-line-strong md:grid-cols-3">
            {process.map((s, i) => (
              <li key={s.title} className="bg-iv-stone p-8 md:p-10">
                <p className="font-mono text-[13px] text-iv-muted">0{i + 1}</p>
                <p className={`mt-4 font-[family-name:var(--font-iv-display)] text-4xl font-extrabold uppercase tracking-[-0.03em] ${i === 2 ? "text-iv-forest" : ""}`}>{s.title}.</p>
                <p className="mt-4 text-[15px] leading-relaxed text-iv-text2">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="iv-section" aria-labelledby="faq-h">
        <div className="iv-wrap grid gap-10 lg:grid-cols-12">
          <h2 id="faq-h" className="iv-h2 lg:col-span-4">Questions.</h2>
          <div className="lg:col-span-7 lg:col-start-6">
            <Faq
              items={[
                { q: "Do you have a fixed price list?", a: "No. You get a quote after a short call, with a clear scope, timeline and price agreed before work starts." },
                { q: "How quickly will you reply?", a: `${site.replyTime}. An engineer reads your message, not a sales script.` },
                { q: "Who will I be talking to?", a: "The engineers who write the code and manage the servers." },
                { q: "What happens after launch?", a: "We can host, update and monitor what we build: bug fixes, security updates and uptime alerts, on a monthly or on-demand plan." },
                { q: "How can we work together?", a: "A fixed project with an agreed scope and price, a monthly retainer for support and new features, or consulting hours for a review or a one-off fix." },
              ]}
            />
          </div>
        </div>
      </section>

      <CtaBand title="Not sure which service you need?" body="Describe the problem. We will tell you what it takes and what it costs.">
        <Link href="/contact/" className="iv-btn iv-btn-onDark">
          Talk to us <Arrow />
        </Link>
      </CtaBand>
    </>
  );
}
