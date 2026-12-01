"use client";
import { useActionState, useState } from "react";
import { saveSeo, type SeoState } from "../../actions";
import { SubmitButton } from "../../SubmitButton";

type Fields = { title: string; description: string; keywords: string };
const SUFFIX = " | Invicly Blog";

/** Counter with a hint when the text is outside what Google usually shows in full. */
function Count({ n, min, max }: { n: number; min: number; max: number }) {
  const off = n > max ? "may be cut off in search results" : n < min ? "short" : "";
  return (
    <span className={`text-[13px] tabular-nums ${off ? "iv-err" : "text-iv-muted"}`}>
      {n} characters{off ? `, ${off}` : ""}
    </span>
  );
}

export function SeoForm({ slug, url, defaults, saved }: { slug: string; url: string; defaults: Fields; saved: (Fields & { noindex: boolean }) | null }) {
  const [state, action] = useActionState<SeoState, FormData>(saveSeo, undefined);
  const [v, setV] = useState<Fields>({ title: saved?.title ?? "", description: saved?.description ?? "", keywords: saved?.keywords ?? "" });
  const [noindex, setNoindex] = useState(saved?.noindex ?? false);
  const title = (v.title || defaults.title) + SUFFIX;
  const description = v.description || defaults.description;

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-12">
      <form action={action} className="grid gap-6 lg:col-span-7">
        <input type="hidden" name="slug" value={slug} />
        <div>
          <label htmlFor="seo-title" className="lbl">
            Title
          </label>
          <input
            id="seo-title"
            name="title"
            className="fld"
            maxLength={120}
            placeholder={defaults.title}
            value={v.title}
            onChange={(e) => setV({ ...v, title: e.target.value })}
          />
          <p className="mt-1.5 flex flex-wrap justify-between gap-2">
            <span className="text-[13px] text-iv-muted">“{SUFFIX.trim()}” is added after it.</span>
            <Count n={title.length} min={30} max={60} />
          </p>
        </div>
        <div>
          <label htmlFor="seo-desc" className="lbl">
            Description
          </label>
          <textarea
            id="seo-desc"
            name="description"
            rows={4}
            className="fld"
            maxLength={320}
            placeholder={defaults.description}
            value={v.description}
            onChange={(e) => setV({ ...v, description: e.target.value })}
          />
          <p className="mt-1.5 text-right">
            <Count n={description.length} min={70} max={160} />
          </p>
        </div>
        <div>
          <label htmlFor="seo-kw" className="lbl">
            Keywords, separated by commas
          </label>
          <input
            id="seo-kw"
            name="keywords"
            className="fld"
            maxLength={500}
            placeholder={defaults.keywords}
            value={v.keywords}
            onChange={(e) => setV({ ...v, keywords: e.target.value })}
          />
        </div>
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" name="noindex" checked={noindex}
            onChange={(e) => setNoindex(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-iv-forest)]" />
          <span>
            Hide from search engines (noindex)
            <span className="block text-iv-text2">The post stays on the site but asks Google not to list it, and leaves the sitemap.</span>
          </span>
        </label>

        {state?.error && (
          <p role="alert" className="iv-alert rounded-md border px-4 py-3 text-sm">
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-sm text-iv-forest">
            {state.ok}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <SubmitButton className="iv-btn iv-btn-primary !min-h-11">Save SEO</SubmitButton>
          {saved && (
            <button
              type="submit"
              name="clear"
              value="1"
              className="iv-btn iv-btn-secondary !min-h-11"
              onClick={() => {
                setV({ title: "", description: "", keywords: "" });
                setNoindex(false);
              }}
            >
              Reset to built-in
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-5">
        <p className="iv-label">Search result preview</p>
        <div className="mt-4 rounded-[10px] border border-iv-line p-5">
          <p className="truncate text-[13px] text-iv-text2">{url}</p>
          <p className="mt-1 line-clamp-2 text-lg leading-snug text-iv-forest">{title}</p>
          <p className="mt-1 line-clamp-3 text-sm text-iv-text2">{description}</p>
        </div>
        <p className="mt-3 text-[13px] text-iv-muted">Google decides the final wording; this shows roughly how it fits.</p>
      </div>
    </div>
  );
}
