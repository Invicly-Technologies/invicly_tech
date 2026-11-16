import Link from "next/link";
import type { ReactNode } from "react";

export const Arrow = () => (
  <span aria-hidden="true" className="iv-arrow">
    →
  </span>
);

export function Breadcrumb({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="font-mono text-[12px] text-iv-muted">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {it.href ? (
              <Link href={it.href} className="hover:text-iv-ink">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-iv-ink">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Editorial page hero: label, display heading, lead, actions, optional aside. */
export function PageHero({ label, title, accent, lead, children, aside, crumbs }: {
  label?: string; title: string; accent?: string; lead?: ReactNode; children?: ReactNode; aside?: ReactNode;
  crumbs?: { href?: string; label: string }[];
}) {
  return (
    <section className="border-b border-iv-line">
      <div className="iv-wrap grid gap-12 pb-16 pt-12 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pb-24 lg:pt-20">
        <div className={aside ? "lg:col-span-7" : "lg:col-span-10"}>
          {crumbs && <Breadcrumb items={crumbs} />}
          {label && <p className={`iv-label ${crumbs ? "mt-8" : ""}`}>{label}</p>}
          <h1 className="iv-display mt-6 max-w-[16ch]">
            {title} {accent && <span className="text-iv-forest">{accent}</span>}
          </h1>
          {lead && <div className="iv-lead mt-7 max-w-[54ch]">{lead}</div>}
          {children && <div className="mt-10 flex flex-wrap items-center gap-3">{children}</div>}
        </div>
        {aside && <div className="lg:col-span-5">{aside}</div>}
      </div>
    </section>
  );
}

export function SectionHead({ id, title, lead, label }: { id?: string; title: string; lead?: ReactNode; label?: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6">
        {label && <p className="iv-label mb-5">{label}</p>}
        <h2 id={id} className="iv-h2">{title}</h2>
      </div>
      {lead && <div className="iv-lead lg:col-span-5 lg:col-start-8 lg:self-end">{lead}</div>}
    </div>
  );
}

export function CtaBand({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <section className="bg-iv-night text-white">
      <div className="iv-wrap grid gap-10 py-20 md:py-28 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h2 className="iv-display !text-white">{title}</h2>
          {body && <p className="mt-6 text-[clamp(1.125rem,1.6vw,1.375rem)] text-white/70">{body}</p>}
        </div>
        <div className="flex flex-col items-start gap-5 lg:col-span-4 lg:items-end">{children}</div>
      </div>
    </section>
  );
}

export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="border-t border-iv-ink">
      {items.map((f) => (
        <details key={f.q} className="group border-b border-iv-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
            {f.q}
            <span aria-hidden="true" className="font-mono text-iv-muted transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="max-w-[64ch] pb-6 text-[15.5px] leading-relaxed text-iv-text2">{f.a}</div>
        </details>
      ))}
    </div>
  );
}
