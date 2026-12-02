import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { hostOf, listShowcase } from "@/lib/showcase";
import { moveSite, toggleSite } from "./actions";
import { SiteForm } from "./SiteForm";
import { SubmitButton } from "../SubmitButton";
import { Badge, DbError, errText, PageHead } from "../ui";

export const metadata: Metadata = { title: "Work" };

export default async function AdminWork({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  let items;
  try {
    items = await listShowcase();
  } catch (err) {
    return (
      <>
        <PageHead title="Work" />
        <DbError error={errText(err)} />
      </>
    );
  }
  const shown = items.filter((x) => x.visible).length;

  return (
    <>
      <PageHead
        title="Work"
        intro={`Demo and client sites shown on the public Work page with a preview. ${items.length} ${items.length === 1 ? "site" : "sites"}, ${shown} shown.`}
      >
        <a href="/work/" target="_blank" rel="noopener" className="iv-btn iv-btn-secondary !min-h-11">
          View Work page ↗
        </a>
      </PageHead>

      {sp.deleted && (
        <p role="status" className="mt-6 rounded-md border border-iv-line px-4 py-3 text-sm">
          Removed <span className="font-medium">{sp.deleted}</span>.
        </p>
      )}

      {items.length ? (
        <ul className="mt-8 divide-y divide-iv-line border-y border-iv-line">
          {items.map((x, i) => (
            <li key={x.id} className="grid gap-4 py-5 sm:grid-cols-12 sm:items-center">
              <Link href={`/admin/work/${x.id}/`} className="block overflow-hidden rounded-[10px] border border-iv-line bg-iv-stone sm:col-span-3" aria-label={`Edit ${x.name}`}>
                {x.hasImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/work/preview/${x.id}/?v=${encodeURIComponent(x.updatedAt)}`} alt="" className="aspect-[16/10] w-full object-cover object-top" loading="lazy" />
                ) : (
                  <span className="flex aspect-[16/10] items-center justify-center text-[13px] text-iv-muted">No preview</span>
                )}
              </Link>
              <div className="min-w-0 sm:col-span-5">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <Link href={`/admin/work/${x.id}/`} className="iv-link">
                    {x.name}
                  </Link>
                  {x.visible ? <Badge tone="forest">Shown</Badge> : <Badge>Hidden</Badge>}
                </p>
                <p className="mt-1 truncate text-sm text-iv-text2">
                  {x.category ? `${x.category} · ` : ""}
                  <a href={x.url} target="_blank" rel="noopener" className="iv-link">
                    {hostOf(x.url)} ↗
                  </a>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-4 sm:justify-end">
                <form action={moveSite}>
                  <input type="hidden" name="id" value={x.id} />
                  <input type="hidden" name="dir" value="up" />
                  <button type="submit" disabled={i === 0} aria-label={`Move ${x.name} up`} className="iv-btn iv-btn-secondary !min-h-11 !px-3 disabled:opacity-40">
                    ↑
                  </button>
                </form>
                <form action={moveSite}>
                  <input type="hidden" name="id" value={x.id} />
                  <input type="hidden" name="dir" value="down" />
                  <button type="submit" disabled={i === items.length - 1} aria-label={`Move ${x.name} down`} className="iv-btn iv-btn-secondary !min-h-11 !px-3 disabled:opacity-40">
                    ↓
                  </button>
                </form>
                <form action={toggleSite}>
                  <input type="hidden" name="id" value={x.id} />
                  <input type="hidden" name="visible" value={x.visible ? "0" : "1"} />
                  <SubmitButton className={`iv-btn !min-h-11 ${x.visible ? "iv-btn-secondary" : "iv-btn-primary"}`}>{x.visible ? "Hide" : "Show"}</SubmitButton>
                </form>
                <Link href={`/admin/work/${x.id}/`} className="iv-btn iv-btn-secondary !min-h-11">
                  Edit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 border-y border-iv-line py-8 text-sm text-iv-muted">No sites yet. Add the first one below; the Work page appears on the site once at least one site is shown.</p>
      )}

      <section className="mt-14 max-w-3xl border-t border-iv-line pt-10">
        <h2 className="iv-h3">Add a site.</h2>
        <p className="mt-2 text-[15px] text-iv-text2">Add a demo or a site you built for a client. Only add client sites you have permission to show.</p>
        <div className="mt-6">
          <SiteForm />
        </div>
      </section>
    </>
  );
}
