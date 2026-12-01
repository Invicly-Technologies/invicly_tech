import type { Metadata } from "next";
import Link from "next/link";
import { products } from "@/data/products";
import { requireAdmin } from "@/lib/admin-auth";
import { readVisibility } from "@/lib/product-visibility";
import { adminLogout, setProductVisibility } from "./actions";
import { SubmitButton } from "./SubmitButton";

export const metadata: Metadata = { title: "Products" };

export default async function AdminPage() {
  const email = await requireAdmin();
  let visibility: Awaited<ReturnType<typeof readVisibility>> | null = null;
  let dbError = "";
  try {
    visibility = await readVisibility();
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="iv-h3">Products</h1>
          <p className="mt-2 text-[15px] text-iv-text2">Hidden products disappear from the home page, products page, footer and sitemap, and their pages return 404.</p>
        </div>
        <form action={adminLogout}>
          <button type="submit" className="iv-link text-sm">Log out ({email})</button>
        </form>
      </div>

      {dbError ? (
        <p role="alert" className="mt-8 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm">
          Could not reach the database, so visibility cannot be changed right now. {dbError}
        </p>
      ) : (
        <ul className="mt-8 divide-y divide-iv-line border-y border-iv-line">
          {products.map((p) => {
            const shown = visibility![p.slug];
            return (
              <li key={p.slug} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="flex items-center gap-2.5 font-semibold">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: p.accent }} />
                    {p.name}
                    <span className={`rounded px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider ${shown ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-iv-ink/10 text-iv-muted"}`}>
                      {shown ? "Shown" : "Hidden"}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-iv-text2">
                    {p.category} · {shown ? <Link href={`/products/${p.slug}/`} className="iv-link">View page</Link> : "not on the site"}
                  </p>
                </div>
                <form action={setProductVisibility}>
                  <input type="hidden" name="slug" value={p.slug} />
                  <input type="hidden" name="visible" value={shown ? "0" : "1"} />
                  <SubmitButton className={`iv-btn !min-h-11 ${shown ? "iv-btn-secondary" : "iv-btn-primary"}`}>{shown ? "Hide" : "Show"}</SubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 text-sm text-iv-muted">Changes show on the public site right away.</p>
    </div>
  );
}
