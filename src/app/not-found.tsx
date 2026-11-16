import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/brand/BrandHeader";
import { BrandFooter } from "@/components/brand/BrandFooter";
import { Arrow } from "@/components/brand/ui";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

const links = [
  { href: "/", label: "Home" },
  { href: "/services/", label: "Services" },
  { href: "/products/", label: "Products" },
  { href: "/learn/", label: "Invicly Learn" },
  { href: "/blog/", label: "Insights" },
  { href: "/contact/", label: "Contact" },
];

export default function NotFound() {
  return (
    <div className="ivx">
      <BrandHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        <section className="iv-wrap grid min-h-[70vh] gap-12 py-20 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="iv-label">Error 404</p>
            <h1 className="iv-display mt-6">
              This page <span className="text-iv-forest">wandered off.</span>
            </h1>
            <p className="iv-lead mt-6 max-w-[44ch]">The link may be old or mistyped. One of these should get you back on track.</p>
            <Link href="/" className="iv-btn iv-btn-primary mt-10">
              Back to home <Arrow />
            </Link>
          </div>
          <nav aria-label="Popular pages" className="lg:col-span-4 lg:col-start-9">
            <ul className="border-t border-iv-ink">
              {links.map((l) => (
                <li key={l.href} className="border-b border-iv-line">
                  <Link href={l.href} className="flex min-h-14 items-center justify-between text-[17px] font-semibold hover:text-iv-forest">
                    {l.label} <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </main>
      <BrandFooter />
    </div>
  );
}
