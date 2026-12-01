import type { Metadata } from "next";
import Link from "next/link";
import { FullLogo } from "@/components/ui/Logo";
import { getAdmin } from "@/lib/admin-auth";
import { adminLogout } from "./actions";
import { AdminNav } from "./AdminNav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Invicly admin" },
  robots: { index: false, follow: false },
};

// Always read the live session and database; never cache admin pages.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const email = await getAdmin();
  return (
    <div className="ivx min-h-dvh bg-iv-paper text-iv-ink">
      <header className="border-b border-iv-line">
        <div className="iv-wrap flex h-[64px] items-center justify-between gap-4">
          <Link href="/" aria-label="Invicly Technologies home" className="flex min-h-11 shrink-0 items-center">
            <FullLogo height={26} />
          </Link>
          {email ? (
            <form action={adminLogout} className="flex min-w-0 items-center gap-3">
              <span className="truncate text-sm text-iv-muted max-sm:hidden">{email}</span>
              <button type="submit" className="iv-link min-h-11 text-sm">
                Log out
              </button>
            </form>
          ) : (
            <span className="iv-label">Admin</span>
          )}
        </div>
      </header>
      {email && <AdminNav />}
      <main id="main" className="iv-wrap py-10 md:py-14">
        {children}
      </main>
    </div>
  );
}
