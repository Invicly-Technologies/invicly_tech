import type { Metadata } from "next";
import Link from "next/link";
import { process, values } from "@/data/site";
import type { ProductSlug } from "@/data/products";
import { siteOg } from "@/lib/seo";
import { PageHero, CtaBand, Arrow } from "@/components/brand/ui";
import { getVisibleProducts, listNames } from "@/lib/product-visibility";

const jobs: Record<ProductSlug, string> = { flow: "task management", spendly: "personal finance", kivo: "time tracking", unreel: "digital wellbeing" };

export const metadata: Metadata = {
  title: "About",
  description: "Invicly Technologies is a product-led software company. We build our own software and bring the same standards to websites, apps and cloud work for businesses.",
  alternates: { canonical: "/about/" },
  openGraph: siteOg("/about/"),
};

export default async function AboutPage() {
  const products = await getVisibleProducts();
  const jobList = listNames(products.map((p) => ({ name: jobs[p.slug] })));
  return (
    <>
      <PageHero
        label="About Invicly"
        title="We build what we would"
        accent="want to use."
        lead={`Invicly Technologies is a product-led software company. We make our own software${products.length ? `, ${listNames(products)},` : ""} and we use the same skills to build websites, apps and cloud setups for businesses.`}
      />

      {/* Two halves of the company */}
      <section className="iv-section" aria-labelledby="two-h">
        <div className="iv-wrap">
          <h2 id="two-h" className="iv-h2 max-w-[18ch]">One company, two kinds of work.</h2>
          <div className="mt-14 grid border-t border-iv-ink md:grid-cols-2">
            <article className="iv-reveal border-b border-iv-line py-10 md:border-b-0 md:pr-10">
              <p className="iv-label">A — Our products</p>
              <h3 className="iv-h3 mt-4">Software for everyday use</h3>
              <p className="mt-3 max-w-[48ch] text-[15.5px] leading-relaxed text-iv-text2">
                {jobList ? `${jobList.charAt(0).toUpperCase()}${jobList.slice(1)}. ` : ""}Each product does one job well.
              </p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                {products.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/products/${p.slug}/`} className="iv-link">
                      {p.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
            <article className="iv-reveal py-10 md:border-l md:border-iv-line md:pl-10">
              <p className="iv-label">B — For businesses</p>
              <h3 className="iv-h3 mt-4">Engineering for your business</h3>
              <p className="mt-3 max-w-[48ch] text-[15.5px] leading-relaxed text-iv-text2">
                Websites, Android apps, Windows and Linux software, cloud and server management, automation, support and consulting.
              </p>
              <Link href="/services/" className="iv-link mt-6">
                See the services <Arrow />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* Philosophy */}
      <section className="iv-section bg-iv-night text-white" aria-labelledby="phil-h">
        <div className="iv-wrap grid gap-10 lg:grid-cols-12">
          <p id="phil-h" className="iv-label !text-white/50 lg:col-span-3">Our philosophy</p>
          <blockquote className="lg:col-span-9">
            <p className="font-[family-name:var(--font-iv-display)] text-[clamp(1.75rem,3.6vw,3rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
              Building our own products keeps us honest. We live with the decisions we make, so we make them carefully, and we bring that same care to every client project.
            </p>
          </blockquote>
        </div>
      </section>

      {/* Values */}
      <section className="iv-section" aria-labelledby="val-h">
        <div className="iv-wrap grid gap-10 lg:grid-cols-12">
          <h2 id="val-h" className="iv-h2 lg:col-span-4">How we work.</h2>
          <dl className="grid gap-x-10 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
            {values.map((v, i) => (
              <div key={v.title} className="iv-reveal border-t border-iv-line-strong py-7">
                <dt className="flex items-baseline gap-3">
                  <span className="font-mono text-[12px] text-iv-muted">0{i + 1}</span>
                  <span className="text-[19px] font-bold">{v.title}</span>
                </dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-iv-text2">{v.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Think. Build. Invicly. */}
      <section className="iv-section border-t border-iv-line bg-iv-stone" aria-labelledby="tbi-h">
        <div className="iv-wrap">
          <h2 id="tbi-h" className="iv-label">Think → Build → Invicly</h2>
          <ol className="mt-10 border-t border-iv-ink">
            {process.map((s, i) => (
              <li key={s.title} className="iv-reveal grid gap-4 border-b border-iv-line-strong py-8 md:grid-cols-12 md:items-baseline md:gap-8">
                <span className="font-mono text-[13px] text-iv-muted md:col-span-1">0{i + 1}</span>
                <span className={`iv-word font-[family-name:var(--font-iv-display)] text-[clamp(2.5rem,6vw,4.5rem)] font-extrabold uppercase leading-none tracking-[-0.035em] md:col-span-5 ${i === 2 ? "text-iv-forest" : ""}`}>
                  {s.title}.
                </span>
                <p className="max-w-[48ch] text-[16px] leading-relaxed text-iv-text2 md:col-span-6">{s.about}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <CtaBand title="Let's build something together." body="Tell us about your project. We reply within one business day.">
        <Link href="/contact/" className="iv-btn iv-btn-onDark">
          Get in touch <Arrow />
        </Link>
      </CtaBand>
    </>
  );
}
