import type { Metadata } from "next";
import Link from "next/link";
import { FullLogo } from "@/components/ui/Logo";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Invicly admin" },
  robots: { index: false, follow: false },
};

// Always read the live session and database; never cache admin pages.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ivx min-h-dvh bg-iv-paper text-iv-ink">
      <header className="border-b border-iv-line">
        <div className="iv-wrap flex h-[64px] items-center justify-between gap-4">
          <Link href="/" aria-label="Invicly Technologies home" className="flex min-h-11 items-center">
            <FullLogo height={26} />
          </Link>
          <span className="iv-label">Admin</span>
        </div>
      </header>
      <main id="main" className="iv-wrap py-10 md:py-14">
        {children}
      </main>
    </div>
  );
}
