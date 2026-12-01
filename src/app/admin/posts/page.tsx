import type { Metadata } from "next";
import Link from "next/link";
import { postHref, posts } from "@/data/learn/blog";
import { paths } from "@/data/learn/paths";
import { requireAdmin } from "@/lib/admin-auth";
import { viewTotals } from "@/lib/page-views";
import { readSeoOverrides } from "@/lib/seo-overrides";
import { Badge, DbError, errText, fmtNum, PageHead, Pager } from "../ui";

export const metadata: Metadata = { title: "Posts & SEO" };

const PER_PAGE = 50;
const SORTS = { views: "Most viewed, 30 days", total: "Most viewed, all time", title: "Title A–Z", seo: "Custom SEO first" } as const;
type Sort = keyof typeof SORTS;

export default async function AdminPosts({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 100);
  const series = paths.some((p) => p.slug === sp.series) ? sp.series! : "";
  const sort: Sort = sp.sort && sp.sort in SORTS ? (sp.sort as Sort) : "views";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  let totals, seo;
  try {
    [totals, seo] = await Promise.all([viewTotals(), readSeoOverrides()]);
  } catch (err) {
    return (
      <>
        <PageHead title="Posts & SEO" />
        <DbError error={errText(err)} />
      </>
    );
  }

  const zero = { total: 0, d7: 0, d30: 0 };
  const rows = posts
    .filter((p) => (!series || p.pathSlug === series) && (!q || p.title.toLowerCase().includes(q) || p.slug.includes(q)))
    .map((p) => ({ p, v: totals.get(postHref(p.slug)) ?? zero, s: seo[postHref(p.slug)] }));
  rows.sort((a, b) => {
    if (sort === "views") return b.v.d30 - a.v.d30 || b.v.total - a.v.total || a.p.title.localeCompare(b.p.title);
    if (sort === "total") return b.v.total - a.v.total || a.p.title.localeCompare(b.p.title);
    if (sort === "seo") return Number(!!b.s) - Number(!!a.s) || a.p.title.localeCompare(b.p.title);
    return a.p.title.localeCompare(b.p.title);
  });
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const shown = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  let blog30 = 0;
  let blogAll = 0;
  for (const [path, t] of totals)
    if (path.startsWith("/blog/")) {
      blog30 += t.d30;
      blogAll += t.total;
    }
  const custom = Object.keys(seo).filter((k) => k.startsWith("/blog/")).length;

  return (
    <>
      <PageHead
        title="Posts & SEO"
        intro={`${fmtNum(posts.length)} blog posts · ${fmtNum(blog30)} views in 30 days, ${fmtNum(blogAll)} all time · ${custom} with custom SEO. Open a post to see its views and change its search title, description and keywords.`}
      />

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor="q" className="lbl">
            Search title
          </label>
          <input id="q" name="q" type="search" defaultValue={sp.q ?? ""} className="fld" autoComplete="off" />
        </div>
        <div className="min-w-0 basis-56">
          <label htmlFor="series" className="lbl">
            Series
          </label>
          <select id="series" name="series" defaultValue={series} className="fld">
            <option value="">All series</option>
            {paths.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div className="basis-48">
          <label htmlFor="sort" className="lbl">
            Sort
          </label>
          <select id="sort" name="sort" defaultValue={sort} className="fld">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="iv-btn iv-btn-primary !min-h-11">
          Show
        </button>
      </form>

      <p className="mt-6 text-sm text-iv-muted">
        {fmtNum(rows.length)} {rows.length === 1 ? "post" : "posts"}
      </p>
      <div className="mt-2 hidden grid-cols-12 gap-4 border-b border-iv-line pb-2 md:grid">
        <span className="iv-label col-span-7">Post</span>
        <span className="iv-label col-span-1 text-right">7 days</span>
        <span className="iv-label col-span-1 text-right">30 days</span>
        <span className="iv-label col-span-1 text-right">All</span>
        <span className="iv-label col-span-2 text-right">SEO</span>
      </div>
      <ul className="divide-y divide-iv-line border-b border-iv-line max-md:border-t">
        {shown.map(({ p, v, s }) => (
          <li key={p.slug} className="grid grid-cols-3 gap-x-4 gap-y-1 py-4 text-sm md:grid-cols-12 md:items-center">
            <div className="col-span-3 min-w-0 md:col-span-7">
              <Link href={`/admin/posts/${p.slug}/`} className="iv-link block truncate font-medium">
                {p.title}
              </Link>
              <p className="truncate text-iv-text2">
                {p.pathTitle} · {p.moduleTitle}
              </p>
            </div>
            <p className="tabular-nums text-iv-text2 md:col-span-1 md:text-right">
              <span className="text-iv-muted md:hidden">7d </span>
              {fmtNum(v.d7)}
            </p>
            <p className="tabular-nums text-iv-text2 md:col-span-1 md:text-right">
              <span className="text-iv-muted md:hidden">30d </span>
              {fmtNum(v.d30)}
            </p>
            <p className="tabular-nums text-iv-text2 md:col-span-1 md:text-right">
              <span className="text-iv-muted md:hidden">All </span>
              {fmtNum(v.total)}
            </p>
            <p className="col-span-3 flex gap-2 md:col-span-2 md:justify-end">
              {s?.noindex && <Badge tone="warn">Noindex</Badge>}
              {s ? <Badge tone="forest">Custom</Badge> : <Badge>Default</Badge>}
            </p>
          </li>
        ))}
        {!shown.length && <li className="py-8 text-sm text-iv-muted">No posts match.</li>}
      </ul>

      <Pager page={page} pages={pages} base="/admin/posts/" params={{ q: sp.q ?? "", series, sort: sort === "views" ? "" : sort }} />
    </>
  );
}
