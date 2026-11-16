import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/ContactForm";
import { site } from "@/data/site";
import { siteOg } from "@/lib/seo";
import { Breadcrumb } from "@/components/brand/ui";

export const metadata: Metadata = {
  title: "Contact",
  description: `Tell Invicly Technologies what you want to build. Email ${site.email} or use the form. We reply within one business day.`,
  alternates: { canonical: "/contact/" },
  openGraph: siteOg("/contact/"),
};

const steps = [
  { title: "We read it", body: "An engineer reads your message, not a sales script." },
  { title: "We reply", body: "Within one business day, with questions or a suggested plan." },
  { title: "We scope it", body: "A short call, then a clear scope, timeline and price." },
];

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-iv-line">
        <div className="iv-wrap grid gap-14 pb-20 pt-12 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pb-28">
          <div className="lg:col-span-5">
            <Breadcrumb items={[{ href: "/", label: "Home" }, { label: "Contact" }]} />
            <h1 className="iv-display mt-8">
              Tell us what you want to <span className="text-iv-forest">build.</span>
            </h1>
            <p className="iv-lead mt-7 max-w-[42ch]">Share a few details and we will reply within one business day with questions or a plan.</p>
            <dl className="mt-12 border-t border-iv-ink">
              <div className="border-b border-iv-line py-5">
                <dt className="iv-label">Email</dt>
                <dd className="mt-1.5">
                  <a href={`mailto:${site.email}`} className="iv-link break-all text-lg">
                    {site.email}
                  </a>
                </dd>
              </div>
              <div className="border-b border-iv-line py-5">
                <dt className="iv-label">Response time</dt>
                <dd className="mt-1.5 text-lg font-semibold">{site.replyTime}</dd>
              </div>
            </dl>
            <ol className="mt-12 space-y-6">
              {steps.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[36px_1fr] gap-3">
                  <span className="font-mono text-[13px] text-iv-muted">0{i + 1}</span>
                  <div>
                    <p className="font-semibold">{s.title}</p>
                    <p className="mt-1 text-[15px] text-iv-text2">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h2 className="sr-only">Project enquiry form</h2>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
