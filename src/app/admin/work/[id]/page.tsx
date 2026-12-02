import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getShowcaseItem, hostOf } from "@/lib/showcase";
import { removePreview } from "../actions";
import { SiteForm } from "../SiteForm";
import { CapturePreview, DeleteSite } from "./SiteTools";
import { SubmitButton } from "../../SubmitButton";
import { Badge, DbError, errText, fmtDate, PageHead } from "../../ui";

export const metadata: Metadata = { title: "Edit site" };

const SOURCES: Record<string, string> = { upload: "uploaded", screenshot: "captured screenshot", "og:image": "the site's sharing image" };

export default async function AdminWorkItem({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const id = Number.parseInt((await params).id, 10);
  const sp = await searchParams;
  let item;
  try {
    item = Number.isInteger(id) ? await getShowcaseItem(id) : null;
  } catch (err) {
    return (
      <>
        <PageHead title="Edit site" />
        <DbError error={errText(err)} />
      </>
    );
  }
  if (!item) notFound();

  return (
    <>
      <Link href="/admin/work/" className="iv-link text-sm">
        ← All sites
      </Link>
      <div className="mt-4">
        <PageHead title={item.name}>{item.visible ? <Badge tone="forest">Shown on site</Badge> : <Badge>Hidden</Badge>}</PageHead>
        <p className="mt-2 text-[15px] text-iv-text2">
          <a href={item.url} target="_blank" rel="noopener" className="iv-link">
            {hostOf(item.url)} ↗
          </a>{" "}
          · changed {fmtDate(item.updatedAt, true)}
        </p>
      </div>
      {sp.added && (
        <p role="status" className="mt-6 rounded-md border border-iv-line px-4 py-3 text-sm">
          Added. {item.hasImage ? "Check the preview below." : "No preview yet: capture one or upload a screenshot."}
        </p>
      )}

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <h2 className="iv-label">Details</h2>
          <div className="mt-4">
            <SiteForm initial={{ id: item.id, name: item.name, url: item.url, category: item.category, description: item.description, visible: item.visible }} />
          </div>
        </section>

        <section className="lg:col-span-5">
          <h2 className="iv-label">Preview</h2>
          <div className="mt-4 overflow-hidden rounded-[10px] border border-iv-line bg-iv-stone">
            {item.hasImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/work/preview/${item.id}/?v=${encodeURIComponent(item.updatedAt)}`} alt={`Preview of ${item.name}`} className="aspect-[16/10] w-full object-cover object-top" />
            ) : (
              <p className="flex aspect-[16/10] items-center justify-center px-6 text-center text-sm text-iv-muted">No preview yet. The Work page shows the site name instead.</p>
            )}
          </div>
          {item.hasImage && <p className="mt-2 text-[13px] text-iv-muted">Source: {SOURCES[item.imageSource] ?? "image"}.</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <CapturePreview id={item.id} />
            {item.hasImage && (
              <form action={removePreview}>
                <input type="hidden" name="id" value={item.id} />
                <SubmitButton className="iv-btn iv-btn-secondary !min-h-11">Remove preview</SubmitButton>
              </form>
            )}
          </div>
        </section>
      </div>

      <section className="mt-16 border-t border-iv-line pt-10">
        <h2 className="iv-h3">Remove this site.</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-iv-text2">Deletes it and its preview. To take it off the site for now, untick &ldquo;Show on the public Work page&rdquo; instead.</p>
        <DeleteSite id={item.id} name={item.name} />
      </section>
    </>
  );
}
