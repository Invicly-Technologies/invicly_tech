import type { ReactNode } from "react";
import { Breadcrumb } from "@/components/brand/ui";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Shared layout for legal pages: title, date, contents list and readable sections. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: ReactNode; sections: LegalSection[] }) {
  return (
    <article>
      <header className="border-b border-iv-line">
        <div className="iv-wrap pb-14 pt-12 md:pt-16">
          <Breadcrumb items={[{ href: "/", label: "Home" }, { label: title }]} />
          <h1 className="iv-display mt-8">{title}</h1>
          <p className="mt-6 font-mono text-[12px] text-iv-muted">Last updated {updated}</p>
        </div>
      </header>
      <div className="iv-wrap grid gap-12 py-16 lg:grid-cols-12 lg:py-24">
        <nav aria-label="Contents" className="lg:col-span-3">
          <div className="lg:sticky lg:top-28">
            <p className="iv-label">Contents</p>
            <ol className="mt-4 space-y-2 text-[14.5px]">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-iv-text2 hover:text-iv-ink">
                    {i + 1}. {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>
        <div className="max-w-[68ch] lg:col-span-8 lg:col-start-5">
          <div className="iv-lead">{intro}</div>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 border-t border-iv-line pt-8 mt-10">
              <h2 className="iv-h3">
                {i + 1}. {s.title}
              </h2>
              <div className="iv-prose mt-4 space-y-4 text-[16px] leading-[1.75] text-iv-text2">{s.body}</div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
