import type { Metadata } from "next";
import Link from "next/link";
import { getPost } from "@/data/learn/blog";
import { products } from "@/data/products";
import { requireAdmin } from "@/lib/admin-auth";
import { dbStats, listUsers, overview, signupsByDay } from "@/lib/admin-data";
import { viewTotals, viewsByDay } from "@/lib/page-views";
import { readVisibility } from "@/lib/product-visibility";
import { DayBars, DbError, errText, fmtBytes, fmtDate, fmtNum, PageHead, Stats } from "./ui";

export const metadata: Metadata = { title: "Overview" };

/** A readable name for a tracked path. */
function pageName(path: string) {
  const post = path.startsWith("/blog/") ? getPost(path.split("/")[2] ?? "") : undefined;
  if (post) return { name: post.title, admin: `/admin/posts/${post.slug}/` };
  return { name: path === "/" ? "Home" : path, admin: null };
}

export default async function AdminOverview() {
  await requireAdmin();
  let data;
  try {
    const [o, totals, days, signups, db, newest, vis] = await Promise.all([
      overview(),
      viewTotals(),
      viewsByDay(30),
      signupsByDay(30),
      dbStats(),
      listUsers("", 1, "new"),
      readVisibility(),
    ]);
    data = { o, totals, days, signups, db, newest: newest.rows.slice(0, 6), vis };
  } catch (err) {
    return (
      <>
        <PageHead title="Overview" />
        <DbError error={errText(err)} />
      </>
    );
  }
  const { o, totals, days, signups, db, newest, vis } = data;

  let views30 = 0;
  let blog30 = 0;
  let allTime = 0;
  for (const [path, t] of totals) {
    views30 += t.d30;
    allTime += t.total;
    if (path.startsWith("/blog/")) blog30 += t.d30;
  }
  const top = [...totals].filter(([, t]) => t.d30 > 0).sort((a, b) => b[1].d30 - a[1].d30).slice(0, 10);
  const shown = products.filter((p) => vis[p.slug]).length;

  return (
    <>
      <PageHead title="Overview" intro="Invicly Learn accounts, site traffic and the database at a glance. Dates and days are India time." />

      <Stats
        items={[
          {
            label: "Learn users",
            value: fmtNum(o.users - o.testUsers),
            note: (
              <>
                real users · <Link href="/admin/users/?kind=test" className="iv-link">{o.testUsers} test</Link> · +{o.users7} this week
              </>
            ),
          },
          { label: "Verified email", value: fmtNum(o.verified), note: `${o.users ? Math.round((o.verified / o.users) * 100) : 0}% of users` },
          { label: "Active learners", value: fmtNum(o.activeLearners7), note: `logged study in the last 7 days` },
          { label: "Study plans", value: fmtNum(o.plans), note: `${fmtNum(o.studyHours30)} hours studied in 30 days` },
          { label: "Page views", value: fmtNum(views30), note: `last 30 days · ${fmtNum(allTime)} all time` },
          { label: "Blog views", value: fmtNum(blog30), note: "last 30 days" },
          { label: "Database", value: fmtBytes(db.sizeBytes), note: `${db.connections} of ${db.maxConnections} connections in use` },
          { label: "Products shown", value: `${shown} of ${products.length}`, note: <Link href="/admin/products/" className="iv-link">Show or hide</Link> },
        ]}
      />

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section>
          <h2 className="iv-label">Page views per day</h2>
          <DayBars data={days} label="30 days" />
        </section>
        <section>
          <h2 className="iv-label">New Learn users per day</h2>
          <DayBars data={signups} label="30 days" unit="sign-ups" />
        </section>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="iv-label">Most viewed pages, 30 days</h2>
            <Link href="/admin/posts/?sort=views" className="iv-link text-sm">
              All posts
            </Link>
          </div>
          {top.length ? (
            <ol className="mt-4 divide-y divide-iv-line border-y border-iv-line">
              {top.map(([path, t]) => {
                const p = pageName(path);
                return (
                  <li key={path} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="min-w-0 truncate">
                      {p.admin ? (
                        <Link href={p.admin} className="iv-link">
                          {p.name}
                        </Link>
                      ) : (
                        <a href={path} className="iv-link">
                          {p.name}
                        </a>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums text-iv-text2">{fmtNum(t.d30)}</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-iv-muted">No views counted yet. Views are counted from now on, one per page per visitor session.</p>
          )}
        </section>

        <section>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="iv-label">Newest users</h2>
            <Link href="/admin/users/" className="iv-link text-sm">
              All {fmtNum(o.users)} users
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-iv-line border-y border-iv-line">
            {newest.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <Link href={`/admin/users/${u.id}/`} className="iv-link min-w-0 truncate">
                  {u.email}
                </Link>
                <span className="shrink-0 text-iv-muted">{fmtDate(u.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
