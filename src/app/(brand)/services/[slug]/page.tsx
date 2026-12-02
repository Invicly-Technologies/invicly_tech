import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { services } from "@/data/services";
import { serviceDetails } from "@/data/serviceDetails";
import { capabilityGroups, process } from "@/data/site";
import { JsonLd, abs, breadcrumbLd, organizationRef, siteOg } from "@/lib/seo";
import { Breadcrumb, CtaBand, Faq, Arrow } from "@/components/brand/ui";

type Params = { slug: string };
// Known pages are prerendered from generateStaticParams; unknown ones fall through to notFound() below.
// Not `dynamicParams = false`: with it, an admin save (revalidatePath/revalidateTag) re-rendered these pages as 404.
export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

const get = (slug: string) => services.find((s) => s.slug === slug);

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const s = get((await params).slug);
  if (!s) return {};
  return {
    title: s.title,
    description: s.summary,
    alternates: { canonical: `/services/${s.slug}/` },
    openGraph: siteOg(`/services/${s.slug}/`, { title: `${s.title} | Invicly Technologies`, description: s.summary }),
  };
}

export default async function ServicePage({ params }: { params: Promise<Params> }) {
  const s = get((await params).slug);
  if (!s) notFound();
  const d = serviceDetails[s.slug];
  const group = capabilityGroups.find((g) => (g.services as readonly string[]).includes(s.slug));
  const related = services.filter((o) => o.slug !== s.slug && (group?.services as readonly string[] | undefined)?.includes(o.slug));
  const others = [...related, ...services.filter((o) => o.slug !== s.slug && !related.includes(o))].slice(0, 3);

  return (
    <>
      <JsonLd
        data={[
          { "@type": "Service", name: s.title, description: s.summary, provider: organizationRef, areaServed: "Worldwide", url: abs(`/services/${s.slug}/`) },
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Services", path: "/services/" },
            { name: s.title, path: `/services/${s.slug}/` },
          ]),
          { "@type": "FAQPage", mainEntity: d.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
        ]}
      />

      <section className="border-b border-iv-line">
        <div className="iv-wrap pb-16 pt-12 md:pt-16 lg:pb-24">
          <Breadcrumb items={[{ href: "/", label: "Home" }, { href: "/services/", label: "Services" }, { label: s.title }]} />
          {group && <p className="iv-label mt-10">{group.name}</p>}
          <h1 className="iv-display mt-6 max-w-[18ch]">{s.title}</h1>
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <p className="iv-lead lg:col-span-6">{s.summary}</p>
            <div className="flex flex-wrap items-start gap-3 lg:col-span-5 lg:col-start-8 lg:justify-end">
              <Link href="/contact/" className="iv-btn iv-btn-primary">
                Discuss your project <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Problem → approach */}
      <section className="iv-section">
        <div className="iv-wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="iv-label">The problem</p>
            <p className="mt-5 font-[family-name:var(--font-iv-display)] text-[clamp(1.5rem,2.6vw,2.125rem)] font-semibold leading-[1.2] tracking-[-0.02em]">{d.problem}</p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="iv-label">How we solve it</p>
            <p className="iv-lead mt-5">{d.approach}</p>
          </div>
        </div>
      </section>

      {/* Deliverables + technologies */}
      <section className="iv-section bg-iv-stone" aria-labelledby="del-h">
        <div className="iv-wrap grid gap-12 lg:grid-cols-12">
          <h2 id="del-h" className="iv-h2 lg:col-span-4">What you get.</h2>
          <div className="lg:col-span-7 lg:col-start-6">
            <ul className="border-t border-iv-ink">
              {s.points.map((pt, i) => (
                <li key={pt} className="iv-reveal grid grid-cols-[48px_1fr] items-baseline border-b border-iv-line-strong py-6">
                  <span className="font-mono text-[13px] text-iv-muted">0{i + 1}</span>
                  <span className="text-[18px] font-semibold">{pt}</span>
                </li>
              ))}
            </ul>
            <p className="iv-label mt-10">Technologies</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {s.tags.map((t) => (
                <li key={t} className="rounded border border-iv-line-strong px-2.5 py-1 font-mono text-[13px] text-iv-text2">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="iv-section" aria-labelledby="pr-h">
        <div className="iv-wrap">
          <h2 id="pr-h" className="iv-h2">How we work.</h2>
          <ol className="mt-12 grid border-t border-iv-ink md:grid-cols-3">
            {process.map((p, i) => (
              <li key={p.title} className={`border-b border-iv-line py-8 md:border-b-0 ${i ? "md:border-l md:pl-8" : "md:pr-8"}`}>
                <p className="font-mono text-[13px] text-iv-muted">0{i + 1}</p>
                <p className={`mt-3 font-[family-name:var(--font-iv-display)] text-3xl font-extrabold uppercase tracking-[-0.03em] ${i === 2 ? "text-iv-forest" : ""}`}>{p.title}.</p>
                <p className="mt-3 text-[15px] leading-relaxed text-iv-text2">{p.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section className="iv-section border-t border-iv-line" aria-labelledby="fq-h">
        <div className="iv-wrap grid gap-10 lg:grid-cols-12">
          <h2 id="fq-h" className="iv-h2 lg:col-span-4">Questions.</h2>
          <div className="lg:col-span-7 lg:col-start-6">
            <Faq items={d.faq} />
          </div>
        </div>
      </section>

      {/* Related services */}
      <section className="border-t border-iv-line bg-iv-stone py-14" aria-labelledby="rel-h">
        <div className="iv-wrap">
          <h2 id="rel-h" className="iv-label">Related services</h2>
          <ul className="mt-6 grid border-t border-iv-line-strong sm:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug} className="border-b border-iv-line-strong sm:border-b-0 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:pl-6">
                <Link href={`/services/${o.slug}/`} className="group block py-6 pr-6">
                  <span className="text-[19px] font-bold group-hover:text-iv-forest">
                    {o.title} <Arrow />
                  </span>
                  <span className="mt-1 block text-[14.5px] text-iv-text2">{o.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand title="Have a project like this?" body="Tell us what you need. We reply within one business day.">
        <Link href="/contact/" className="iv-btn iv-btn-onDark">
          Start a project enquiry <Arrow />
        </Link>
      </CtaBand>
    </>
  );
}
