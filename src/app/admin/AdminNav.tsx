"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/admin/", label: "Home" },
  { href: "/admin/users/", label: "Users" },
  { href: "/admin/posts/", label: "Posts & SEO" },
  { href: "/admin/work/", label: "Work" },
  { href: "/admin/email/", label: "Email" },
  { href: "/admin/products/", label: "Products" },
  { href: "/admin/database/", label: "Database" },
];

export function AdminNav() {
  const path = usePathname() ?? "";
  const norm = path.endsWith("/") ? path : `${path}/`;
  return (
    <nav aria-label="Admin" className="border-b border-iv-line">
      <ul className="iv-wrap flex flex-wrap gap-x-1">
        {tabs.map((t) => {
          const active = t.href === "/admin/" ? norm === "/admin/" : norm.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px flex min-h-11 items-center border-b-2 px-3 text-sm font-medium ${
                  active ? "border-iv-forest text-iv-ink" : "border-transparent text-iv-text2 hover:text-iv-ink"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
