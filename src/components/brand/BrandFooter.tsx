import Link from "next/link";
import { FullLogo } from "@/components/ui/Logo";
import { site, socials } from "@/data/site";
import { services } from "@/data/services";
import { getVisibleProducts } from "@/lib/product-visibility";
import { getVisibleShowcase } from "@/lib/showcase";

type Col = { title: string; links: { href: string; label: string; external?: boolean }[] };

const staticCols: Col[] = [
  { title: "Services", links: services.map((s) => ({ href: `/services/${s.slug}/`, label: s.homeTitle })) },
  {
    title: "Learn & Insights",
    links: [
      { href: "/learn/", label: "Invicly Learn" },
      { href: "/learn/dashboard/", label: "Study dashboard" },
      { href: "/blog/", label: "Insights" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about/", label: "About" },
      { href: "/contact/", label: "Contact" },
      { href: `mailto:${site.email}`, label: site.email, external: true },
    ],
  },
];

export async function BrandFooter() {
  const [products, work] = await Promise.all([getVisibleProducts(), getVisibleShowcase()]);
  // Products column follows /admin visibility; it sits second, after Services. "Our work" appears once a site is shown.
  const company = staticCols[2];
  const cols: Col[] = [
    staticCols[0],
    ...(products.length ? [{ title: "Products", links: products.map((p) => ({ href: `/products/${p.slug}/`, label: p.name })) }] : []),
    staticCols[1],
    work.length ? { ...company, links: [{ href: "/work/", label: "Our work" }, ...company.links] } : company,
  ];
  const social = socials.filter((s) => s.url);
  return (
    <footer className="border-t border-iv-line bg-iv-paper">
      <div className="iv-wrap grid gap-12 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-4">
          <FullLogo height={34} />
          <p className="mt-6 max-w-[30ch] font-[family-name:var(--font-iv-display)] text-xl font-semibold leading-snug">
            Think. Build. Invicly.
          </p>
          <p className="mt-2 max-w-[34ch] text-[15px] text-iv-text2">Thoughtful products. Reliable engineering.</p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 md:col-span-8">
          {cols.map((c) => (
            <div key={c.title}>
              <h2 className="iv-label">{c.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="break-words text-[14.5px] text-iv-text2 transition-colors hover:text-iv-ink">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-iv-line">
        <div className="iv-wrap flex flex-col gap-3 py-6 text-[13px] text-iv-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Invicly Technologies. All rights reserved.</p>
          <ul className="flex gap-5">
            <li>
              <Link href="/privacy-policy/" className="hover:text-iv-ink">Privacy Policy</Link>
            </li>
            <li>
              <Link href="/terms/" className="hover:text-iv-ink">Terms of Use</Link>
            </li>
          </ul>
          {social.length > 0 && (
            <ul className="flex gap-5">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.url} rel="me noopener" target="_blank" className="hover:text-iv-ink">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
