import type { Metadata } from "next";
import Link from "next/link";
import { getPost } from "@/data/learn/blog";
import { paths } from "@/data/learn/paths";
import { products } from "@/data/products";
import { requireAdmin } from "@/lib/admin-auth";
import { dbStats, learnPeriod, listUsers } from "@/lib/admin-data";
import { trafficByDay, visitBreakdown, visitorTotals } from "@/lib/page-views";
import { readVisibility } from "@/lib/product-visibility";
import { listShowcase } from "@/lib/showcase";
import { BarList, DayBars, DbError, Delta, errText, fmtBytes, fmtDate, fmtNum, LineChart, PageHead, Stats } from "./ui";

export const metadata: Metadata = { title: "Home" };

const PERIODS = [7, 30, 90] as const;

/** A readable name for a tracked path, and where to manage it. */
function pageName(path: string): { name: string; admin?: string } {
  if (path === "/") return { name: "Home page" };
  const post = path.startsWith("/blog/") ? getPost(path.split("/")[2] ?? "") : undefined;
  if (post) return { name: post.title, admin: `/admin/posts/${post.slug}/` };
  const learn = path.match(/^\/learn\/paths\/([^/]+)\/$/);
  if (learn) return { name: `Learn: ${paths.find((p) => p.slug === learn[1])?.title ?? learn[1]}` };
  return { name: path };
}

const countryName = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

export default async function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = (PERIODS as readonly number[]).includes(asked) ? asked : 30;

  let data;
  try {
    const [traffic, totals, sources, devices, countries, pages, learn, db, newest, vis, work] = await Promise.all([
      trafficByDay(days),
      visitorTotals(days),
      visitBreakdown("source", days),
      visitBreakdown("device", days, 3),
      visitBreakdown("country", days, 6),
      visitBreakdown("path", days, 8),
      learnPeriod(days),
      dbStats(),
      listUsers("", 1, "new", "real"),
      readVisibility(),
      listShowcase(),
    ]);
    data = { traffic, totals, sources, devices, countries, pages, learn, db, newest: newest.rows.slice(0, 6), vis, work };
  } catch (err) {
    return (
      <>
        <PageHead title="Home" />
        <DbError error={errText(err)} />
      </>
    );
  }
  const { traffic, totals, sources, devices, countries, pages, learn, db, newest, vis, work } = data;
  const perVisitor = totals.current ? totals.viewsCurrent / totals.current : 0;
  const knownCountries = countries.filter((c) => c.label);
  const shownProducts = products.filter((p) => vis[p.slug]).length;

  return (
    <>
      <PageHead title="Home" intro="How the site and Invicly Learn are doing. Days are India time; test accounts are left out.">
        <nav aria-label="Period" className="flex rounded-md border border-iv-line p-1">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={p === 30 ? "/admin/" : `/admin/?days=${p}`}
              aria-current={p === days ? "page" : undefined}
              className={`flex min-h-11 items-center rounded px-3 text-sm font-medium ${p === days ? "bg-iv-ink text-iv-paper" : "text-iv-text2 hover:text-iv-ink"}`}
            >
              {p} days
            </Link>
          ))}
        </nav>
      </PageHead>

      <Stats
        items={[
          { label: "Visitors", value: fmtNum(totals.current), note: <Delta now={totals.current} before={totals.previous} /> },
          { label: "Page views", value: fmtNum(totals.viewsCurrent), note: <Delta now={totals.viewsCurrent} before={totals.viewsPrevious} /> },
          { label: "Pages per visitor", value: perVisitor ? perVisitor.toFixed(1) : "—", note: "how far people read" },
          { label: "New Learn users", value: fmtNum(learn.newUsers), note: <Delta now={learn.newUsers} before={learn.newUsersPrev} /> },
          { label: "Active learners", value: fmtNum(learn.active), note: <Delta now={learn.active} before={learn.activePrev} /> },
          { label: "Study hours", value: fmtNum(learn.studyHours), note: <Delta now={Math.round(learn.studyHours)} before={Math.round(learn.studyHoursPrev)} /> },
          { label: "Learn users", value: fmtNum(learn.totalUsers), note: <Link href="/admin/users/?kind=real" className="iv-link">See all users</Link> },
          {
            label: "On the site",
            value: `${shownProducts} + ${work.filter((w) => w.visible).length}`,
            note: (
              <>
                <Link href="/admin/products/" className="iv-link">products</Link> + <Link href="/admin/work/" className="iv-link">work sites</Link>
              </>
            ),
          },
        ]}
      />

      <section className="mt-12">
        <h2 className="iv-label">Traffic</h2>
        <LineChart
          days={traffic.map((d) => d.day)}
          series={[
            { label: "Page views", values: traffic.map((d) => d.views), tone: "forest" },
            { label: "Visitors", values: traffic.map((d) => d.visitors), tone: "ink" },
          ]}
        />
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section>
          <h2 className="iv-label">Learn users over time</h2>
          <LineChart days={learn.cumulative.map((d) => d.day)} series={[{ label: "Total users", values: learn.cumulative.map((d) => d.views), tone: "forest", total: "last" }]} height={140} />
        </section>
        <section>
          <h2 className="iv-label">New sign-ups per day</h2>
          <DayBars data={learn.signups} label={`${days} days`} unit="sign-ups" />
        </section>
      </div>

      <div className="mt-12 grid gap-12 md:grid-cols-2 lg:grid-cols-3">
        <section>
          <h2 className="iv-label">Where visitors come from</h2>
          <BarList rows={sources.map((s) => ({ key: s.label, label: s.label, value: s.visitors }))} empty="No visits recorded in this period yet." />
        </section>
        <section>
          <h2 className="iv-label">Devices</h2>
          <BarList rows={devices.map((s) => ({ key: s.label, label: s.label || "Unknown", value: s.visitors }))} empty="No visits recorded in this period yet." />
          {knownCountries.length > 0 && (
            <>
              <h2 className="iv-label mt-10">Countries</h2>
              <BarList rows={knownCountries.map((c) => ({ key: c.label, label: countryName(c.label), value: c.visitors }))} empty="" />
            </>
          )}
        </section>
        <section className="md:col-span-2 lg:col-span-1">
          <h2 className="iv-label">Most viewed pages</h2>
          <BarList
            unit="views"
            rows={pages.map((p) => {
              const n = pageName(p.label);
              return {
                key: p.label,
                value: p.views,
                label: n.admin ? (
                  <Link href={n.admin} className="iv-link">
                    {n.name}
                  </Link>
                ) : (
                  <a href={p.label} className="iv-link">
                    {n.name}
                  </a>
                ),
              };
            })}
            empty="No page views recorded in this period yet."
          />
        </section>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="iv-label">Newest users</h2>
            <Link href="/admin/users/?kind=real" className="iv-link text-sm">
              All users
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
            {!newest.length && <li className="py-3 text-sm text-iv-muted">No users yet.</li>}
          </ul>
        </section>
        <section>
          <h2 className="iv-label">System</h2>
          <dl className="mt-4 divide-y divide-iv-line border-y border-iv-line text-sm">
            {[
              ["Database size", fmtBytes(db.sizeBytes)],
              ["Connections", `${db.connections} of ${db.maxConnections}`],
              ["Database running since", fmtDate(db.startedAt)],
              ["Work sites", `${work.length} (${work.filter((w) => w.visible).length} shown)`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="text-iv-text2">{k}</dt>
                <dd className="tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[13px] text-iv-muted">
            Visitors are counted once per day per browser without cookies. Visitor counts start from {fmtDate("2026-12-02")}; page views from 1 Dec 2026.
          </p>
        </section>
      </div>
    </>
  );
}
