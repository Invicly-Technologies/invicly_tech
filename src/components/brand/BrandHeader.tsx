"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FullLogo } from "@/components/ui/Logo";
import { brandNav } from "@/data/site";
import { ThemeToggle } from "@/components/learn/ThemeToggle";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href.replace(/\/$/, ""));
}

/** `items` lets the server layout drop links that would lead to an empty page (Work with no sites). */
export function BrandHeader({ items = brandNav }: { items?: typeof brandNav }) {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    // Lock <html>, not <body>: html has overflow-x: clip, so overflow on body would make body its own
    // scroll box and the sticky header would scroll out of view while the menu is open.
    const root = document.documentElement;
    root.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled || open ? "border-iv-line bg-iv-paper/95 backdrop-blur-sm" : "border-transparent bg-iv-paper"
      }`}
    >
      <div className="iv-wrap flex h-[72px] items-center justify-between gap-6">
        <Link href="/" aria-label="Invicly Technologies home" className="flex min-h-11 items-center">
          <FullLogo height={30} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {items.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-11 items-center px-3 text-[14.5px] font-medium transition-colors ${
                      active ? "text-iv-ink" : "text-iv-text2 hover:text-iv-ink"
                    }`}
                  >
                    {n.label}
                    {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-2 h-px bg-iv-forest" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle className="!h-11 !w-11 !rounded-md !border-iv-line !text-iv-ink hover:!translate-y-0 hover:!border-iv-ink hover:!shadow-none" />
          {/* max-sm:!hidden: the unlayered .iv-btn rule sets display and would beat a plain `hidden`. */}
          <Link href="/contact/" className="iv-btn iv-btn-primary !min-h-11 max-sm:!hidden">
            Start a project
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-iv-line lg:hidden"
            aria-expanded={open}
            aria-controls="brand-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden="true" className="relative block h-3 w-5">
              <span className={`absolute left-0 h-[1.5px] w-5 bg-iv-ink transition-transform ${open ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-[1.5px] w-5 bg-iv-ink transition-transform ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>
        </div>
      </div>
    </header>

      {/* Kept outside <header>: the header's backdrop-blur makes it the containing block for fixed
          children, which squeezed this panel into the 72px bar so the menu never showed on phones. */}
      <div
        id="brand-mobile-nav"
        ref={panelRef}
        hidden={!open}
        data-lenis-prevent
        className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto overscroll-contain border-t border-iv-line bg-iv-paper lg:hidden"
      >
        <nav aria-label="Mobile" className="iv-wrap pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
          <ul>
            {items.map((n) => (
              <li key={n.href} className="border-b border-iv-line">
                <Link
                  href={n.href}
                  aria-current={isActive(pathname, n.href) ? "page" : undefined}
                  className="flex min-h-14 items-center justify-between font-[family-name:var(--font-iv-display)] text-2xl font-semibold"
                >
                  {n.label}
                  <span aria-hidden="true" className="text-iv-muted">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/contact/" className="iv-btn iv-btn-primary mt-8 w-full justify-center">
            Start a project
          </Link>
        </nav>
      </div>
    </>
  );
}
