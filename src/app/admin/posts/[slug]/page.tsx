import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, postHref } from "@/data/learn/blog";
import { site } from "@/data/site";
import { requireAdmin } from "@/lib/admin-auth";
import { viewTotals, viewsByDay } from "@/lib/page-views";
import { readSeoOverrides } from "@/lib/seo-overrides";
import { DayBars, DbError, errText, fmtDate, fmtNum, PageHead, Stats } from "../../ui";
import { SeoForm } from "./SeoForm";

export const metadata: Metadata = { title: "Post" };

export default async function AdminPost({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const post = getPost((await params).slug);
  if (!post) notFound();
  const path = postHref(post.slug);

  let data;
  try {
    const [totals, days, seo] = await Promise.all([viewTotals(), viewsByDay(30, path), readSeoOverrides()]);
    data = { v: totals.get(path) ?? { total: 0, d7: 0, d30: 0 }, days, seo: seo[path] ?? null };
  } catch (err) {
    return (
      <>
        <PageHead title={post.title} />
        <DbError error={errText(err)} />
      </>
    );
  }
  const { v, days, seo } = data;

  return (
    <>
      <Link href="/admin/posts/" className="iv-link text-sm">
        ← All posts
      </Link>
      <div className="mt-4">
        <PageHead title={post.title}>
          <a href={path} target="_blank" rel="noopener" className="iv-btn iv-btn-secondary !min-h-11">
            Open post ↗
          </a>
        </PageHead>
        <p className="mt-2 text-[15px] text-iv-text2">
          {post.pathTitle} · {post.moduleTitle} · {post.minutes} min read
        </p>
      </div>

      <Stats
        items={[
          { label: "Views, 7 days", value: fmtNum(v.d7) },
          { label: "Views, 30 days", value: fmtNum(v.d30) },
          { label: "Views, all time", value: fmtNum(v.total) },
          { label: "SEO", value: seo ? (seo.noindex ? "Noindex" : "Custom") : "Default", note: seo ? `changed ${fmtDate(seo.updatedAt, true)}` : "built-in values" },
        ]}
      />

      <section className="mt-12">
        <h2 className="iv-label">Views per day</h2>
        <DayBars data={days} label="30 days" />
      </section>

      <section className="mt-14 border-t border-iv-line pt-10">
        <h2 className="iv-h3">Search and sharing.</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-iv-text2">
          Leave a field empty to keep the built-in value shown as its placeholder. Changes reach the live page within five minutes.
        </p>
        <SeoForm
          slug={post.slug}
          url={`${site.url.replace(/^https?:\/\//, "")}${path}`}
          defaults={{ title: `${post.title}: explained visually`, description: post.summary, keywords: post.keywords.join(", ") }}
          saved={seo ? { title: seo.title, description: seo.description, keywords: seo.keywords, noindex: seo.noindex } : null}
        />
      </section>
    </>
  );
}
