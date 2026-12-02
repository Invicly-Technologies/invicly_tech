import "server-only";
import { sql } from "@/lib/learn/db";
import { posts, postHref, seriesHref } from "@/data/learn/blog";
import { paths } from "@/data/learn/paths";
import { services } from "@/data/services";
import { products } from "@/data/products";

/**
 * Page views for the public site, one row per page per day (India time). The browser reports a view once per
 * page per session (ViewBeacon); /api/view only accepts paths that exist on the site, so the table cannot be
 * filled with made-up URLs.
 */
const TODAY = "(now() AT TIME ZONE 'Asia/Kolkata')::date";

let allowed: Set<string> | null = null;
export function isTrackable(path: string) {
  allowed ??= new Set([
    "/",
    "/products/",
    "/services/",
    "/about/",
    "/contact/",
    "/privacy-policy/",
    "/terms/",
    "/work/",
    "/learn/",
    "/blog/",
    ...services.map((s) => `/services/${s.slug}/`),
    ...products.map((p) => `/products/${p.slug}/`),
    ...paths.map((p) => `/learn/paths/${p.slug}/`),
    ...paths.map((p) => seriesHref(p.slug)),
    ...posts.map((p) => postHref(p.slug)),
  ]);
  return allowed.has(path);
}

let tableReady: Promise<void> | null = null;
function ensureTable() {
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS site_page_views (
      path text NOT NULL,
      day date NOT NULL,
      views integer NOT NULL DEFAULT 0,
      PRIMARY KEY (path, day)
    )`
    .then(() => undefined)
    .catch((err: { code?: string }) => {
      if (err?.code === "23505" || err?.code === "42P07") return;
      tableReady = null;
      throw err;
    });
  return tableReady;
}

export async function recordView(path: string) {
  await ensureTable();
  await sql.query(
    `INSERT INTO site_page_views (path, day, views) VALUES ($1, ${TODAY}, 1)
     ON CONFLICT (path, day) DO UPDATE SET views = site_page_views.views + 1`,
    [path],
  );
}

/** Reads return nothing (instead of failing) until the first view creates the table. */
async function orEmpty<T>(q: PromiseLike<T>, empty: T): Promise<T> {
  try {
    return await q;
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return empty;
    throw err;
  }
}

export type ViewTotals = { total: number; d7: number; d30: number };

/** Views per path: all time, last 7 days and last 30 days (today included). */
export async function viewTotals(): Promise<Map<string, ViewTotals>> {
  const rows = await orEmpty(
    sql.query(
      `SELECT path, sum(views)::int AS total,
              coalesce(sum(views) FILTER (WHERE day > ${TODAY} - 7), 0)::int AS d7,
              coalesce(sum(views) FILTER (WHERE day > ${TODAY} - 30), 0)::int AS d30
       FROM site_page_views GROUP BY path`,
    ),
    [],
  );
  return new Map(rows.map((r) => [r.path as string, { total: r.total, d7: r.d7, d30: r.d30 }]));
}

/** Daily views for the last `days` days, with zero for days without views. All pages, or one path. */
export async function viewsByDay(days: number, path?: string): Promise<{ day: string; views: number }[]> {
  const q = sql.query(
    `SELECT d::date::text AS day, coalesce(sum(v.views), 0)::int AS views
     FROM generate_series(${TODAY} - ($1::int - 1), ${TODAY}, interval '1 day') AS d
     LEFT JOIN site_page_views v ON v.day = d::date AND ($2::text IS NULL OR v.path = $2)
     GROUP BY d ORDER BY d`,
    [days, path ?? null],
  );
  try {
    return (await q) as { day: string; views: number }[];
  } catch (err) {
    if ((err as { code?: string })?.code !== "42P01") throw err;
    // No table yet: the same series of days, all zero.
    const out: { day: string; views: number }[] = [];
    const now = new Date(Date.now() + 5.5 * 3600_000);
    for (let i = days - 1; i >= 0; i--) out.push({ day: new Date(now.getTime() - i * 86400_000).toISOString().slice(0, 10), views: 0 });
    return out;
  }
}

/* ───────────── Visits (for visitors, sources and devices on the admin home) ───────────── */

let visitsReady: Promise<void> | null = null;
function ensureVisits() {
  visitsReady ??= sql`CREATE TABLE IF NOT EXISTS site_visits (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      day date NOT NULL,
      visitor text NOT NULL,
      path text NOT NULL,
      source text NOT NULL DEFAULT '',
      device text NOT NULL DEFAULT '',
      country text NOT NULL DEFAULT ''
    )`
    .then(() => sql`CREATE INDEX IF NOT EXISTS site_visits_day ON site_visits (day)`)
    .then(() => undefined)
    .catch((err: { code?: string }) => {
      if (err?.code === "23505" || err?.code === "42P07") return;
      visitsReady = null;
      throw err;
    });
  return visitsReady;
}

export type VisitMeta = { visitor: string; source: string; device: string; country: string };

/** One row per counted page view. `visitor` is an anonymous id that changes every day (see /api/view). */
export async function recordVisit(path: string, m: VisitMeta) {
  await ensureVisits();
  await sql.query(
    `INSERT INTO site_visits (day, visitor, path, source, device, country) VALUES (${TODAY}, $1, $2, $3, $4, $5)`,
    [m.visitor, path, m.source.slice(0, 100), m.device, m.country.slice(0, 2)],
  );
}

export type DayTraffic = { day: string; views: number; visitors: number };

/** Views and unique visitors per day for the last `days` days, zero-filled. */
export async function trafficByDay(days: number): Promise<DayTraffic[]> {
  const q = sql.query(
    `SELECT d::date::text AS day,
            coalesce((SELECT sum(views) FROM site_page_views v WHERE v.day = d::date), 0)::int AS views,
            coalesce((SELECT count(DISTINCT visitor) FROM site_visits s WHERE s.day = d::date), 0)::int AS visitors
     FROM generate_series(${TODAY} - ($1::int - 1), ${TODAY}, interval '1 day') AS d ORDER BY d`,
    [days],
  );
  try {
    return (await q) as DayTraffic[];
  } catch (err) {
    if ((err as { code?: string })?.code !== "42P01") throw err;
    // A table does not exist yet: fall back to views only.
    return (await viewsByDay(days)).map((d) => ({ ...d, visitors: 0 }));
  }
}

export type Breakdown = { label: string; visitors: number; views: number }[];

/** Visitors and views grouped by source, device, country or page for the last `days` days. */
export async function visitBreakdown(by: "source" | "device" | "country" | "path", days: number, limit = 8): Promise<Breakdown> {
  try {
    return (await sql.query(
      `SELECT ${by} AS label, count(DISTINCT visitor)::int AS visitors, count(*)::int AS views
       FROM site_visits WHERE day > ${TODAY} - $1::int
       GROUP BY ${by} ORDER BY visitors DESC, views DESC LIMIT $2`,
      [days, limit],
    )) as Breakdown;
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return [];
    throw err;
  }
}

/** Unique visitors over a whole period (a visitor on two days counts twice: ids rotate daily). */
export async function visitorTotals(days: number): Promise<{ current: number; previous: number; viewsCurrent: number; viewsPrevious: number }> {
  const zero = { current: 0, previous: 0, viewsCurrent: 0, viewsPrevious: 0 };
  try {
    const [r] = await sql.query(
      `SELECT
         coalesce((SELECT sum(n) FROM (SELECT count(DISTINCT visitor) n FROM site_visits WHERE day > ${TODAY} - $1::int GROUP BY day) a), 0)::int AS current,
         coalesce((SELECT sum(n) FROM (SELECT count(DISTINCT visitor) n FROM site_visits WHERE day <= ${TODAY} - $1::int AND day > ${TODAY} - 2 * $1::int GROUP BY day) b), 0)::int AS previous,
         coalesce((SELECT sum(views) FROM site_page_views WHERE day > ${TODAY} - $1::int), 0)::int AS "viewsCurrent",
         coalesce((SELECT sum(views) FROM site_page_views WHERE day <= ${TODAY} - $1::int AND day > ${TODAY} - 2 * $1::int), 0)::int AS "viewsPrevious"`,
      [days],
    );
    return r as typeof zero;
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return zero;
    throw err;
  }
}
