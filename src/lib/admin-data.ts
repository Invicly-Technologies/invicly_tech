import "server-only";
import { sql } from "@/lib/learn/db";

/** Read-only queries behind the admin screens (Invicly Learn users and the database). */

export type Overview = {
  users: number;
  testUsers: number;
  users7: number;
  users30: number;
  verified: number;
  plans: number;
  activeLearners7: number;
  studyHours30: number;
};

export async function overview(): Promise<Overview> {
  const [r] = await sql`SELECT
      (SELECT count(*) FROM users)::int AS users,
      (SELECT count(*) FROM users WHERE email::text ILIKE '%@example.com')::int AS "testUsers",
      (SELECT count(*) FROM users WHERE created_at > now() - interval '7 days')::int AS users7,
      (SELECT count(*) FROM users WHERE created_at > now() - interval '30 days')::int AS users30,
      (SELECT count(*) FROM users WHERE email_verified_at IS NOT NULL)::int AS verified,
      (SELECT count(*) FROM plans)::int AS plans,
      (SELECT count(DISTINCT user_id) FROM study_logs WHERE created_at > now() - interval '7 days')::int AS "activeLearners7",
      (SELECT coalesce(sum(minutes), 0) FROM study_logs WHERE created_at > now() - interval '30 days')::float8 / 60 AS "studyHours30"`;
  return r as Overview;
}

/** New sign-ups per day for the last `days` days (India time), zero-filled. */
export async function signupsByDay(days: number): Promise<{ day: string; views: number }[]> {
  return (await sql`SELECT d::date::text AS day, count(u.id)::int AS views
    FROM generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - (${days}::int - 1), (now() AT TIME ZONE 'Asia/Kolkata')::date, interval '1 day') AS d
    LEFT JOIN users u ON (u.created_at AT TIME ZONE 'Asia/Kolkata')::date = d::date
    GROUP BY d ORDER BY d`) as { day: string; views: number }[];
}

export type UserRow = {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  verified: boolean;
  timezone: string | null;
  plans: number;
  studyMinutes: number;
  lastActive: Date | null;
};

export const USERS_PER_PAGE = 50;

/** Accounts made by automated tests use @example.com addresses. */
export const TEST_EMAIL = "%@example.com";
export type UserKind = "all" | "real" | "test";

export async function listUsers(q: string, page: number, sort: "new" | "active" | "study", kind: UserKind = "all"): Promise<{ rows: UserRow[]; total: number }> {
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const order = { new: "u.created_at DESC", active: `"lastActive" DESC NULLS LAST, u.created_at DESC`, study: `"studyMinutes" DESC, u.created_at DESC` }[sort];
  const kindSql = { all: "", real: `AND u.email::text NOT ILIKE '${TEST_EMAIL}'`, test: `AND u.email::text ILIKE '${TEST_EMAIL}'` }[kind];
  const where = `${q ? "WHERE (u.email::text ILIKE $1 OR u.name ILIKE $1)" : "WHERE $1::text IS NOT NULL"} ${kindSql}`;
  const rows = await sql.query(
    `SELECT u.id, u.email::text AS email, u.name, u.created_at AS "createdAt", u.email_verified_at IS NOT NULL AS verified, u.timezone,
            (SELECT count(*) FROM plans p WHERE p.user_id = u.id)::int AS plans,
            (SELECT coalesce(sum(minutes), 0) FROM study_logs s WHERE s.user_id = u.id)::int AS "studyMinutes",
            GREATEST((SELECT max(created_at) FROM study_logs s WHERE s.user_id = u.id),
                     (SELECT max(updated_at) FROM plans p WHERE p.user_id = u.id)) AS "lastActive"
     FROM users u ${where}
     ORDER BY ${order}
     LIMIT ${USERS_PER_PAGE} OFFSET $2`,
    [like, (page - 1) * USERS_PER_PAGE],
  );
  const [{ n }] = await sql.query(`SELECT count(*)::int AS n FROM users u ${where}`, [like]);
  return { rows: rows as UserRow[], total: n };
}

export type UserDetail = UserRow & {
  plansList: { id: string; title: string; pathSlug: string; status: string; startDate: string; items: number; done: number; createdAt: Date }[];
  logs: { logDate: string; minutes: number; note: string | null; planTitle: string | null; itemTitle: string | null }[];
  studyDays: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getUser(id: string): Promise<UserDetail | null> {
  if (!UUID.test(id)) return null;
  const [u] = await sql`SELECT u.id, u.email::text AS email, u.name, u.created_at AS "createdAt", u.email_verified_at IS NOT NULL AS verified, u.timezone,
      (SELECT count(*) FROM plans p WHERE p.user_id = u.id)::int AS plans,
      (SELECT coalesce(sum(minutes), 0) FROM study_logs s WHERE s.user_id = u.id)::int AS "studyMinutes",
      (SELECT count(DISTINCT log_date) FROM study_logs s WHERE s.user_id = u.id)::int AS "studyDays",
      GREATEST((SELECT max(created_at) FROM study_logs s WHERE s.user_id = u.id),
               (SELECT max(updated_at) FROM plans p WHERE p.user_id = u.id)) AS "lastActive"
    FROM users u WHERE u.id = ${id}`;
  if (!u) return null;
  const plansList = await sql`SELECT p.id, p.title, p.path_slug AS "pathSlug", p.status, p.start_date::text AS "startDate", p.created_at AS "createdAt",
      (SELECT count(*) FROM plan_items i WHERE i.plan_id = p.id)::int AS items,
      (SELECT count(*) FROM plan_items i WHERE i.plan_id = p.id AND i.completed_on IS NOT NULL)::int AS done
    FROM plans p WHERE p.user_id = ${id} ORDER BY p.created_at DESC`;
  const logs = await sql`SELECT l.log_date::text AS "logDate", l.minutes, l.note, p.title AS "planTitle", i.title AS "itemTitle"
    FROM study_logs l LEFT JOIN plans p ON p.id = l.plan_id LEFT JOIN plan_items i ON i.id = l.item_id
    WHERE l.user_id = ${id} ORDER BY l.log_date DESC, l.created_at DESC LIMIT 30`;
  return { ...(u as UserRow & { studyDays: number }), plansList, logs } as UserDetail;
}

export type DbStats = {
  version: string;
  startedAt: Date;
  database: string;
  sizeBytes: number;
  databases: { name: string; sizeBytes: number | null }[];
  connections: number;
  maxConnections: number;
  tables: { name: string; rows: number; sizeBytes: number }[];
};

export async function dbStats(): Promise<DbStats> {
  const [base] = await sql`SELECT split_part(version(), ' on ', 1) AS version, pg_postmaster_start_time() AS "startedAt",
      current_database() AS database, pg_database_size(current_database())::float8 AS "sizeBytes",
      (SELECT count(*) FROM pg_stat_activity WHERE datname IS NOT NULL)::int AS connections,
      current_setting('max_connections')::int AS "maxConnections"`;
  // Sizes of the other apps' databases (Flow, Spendly); null where this login may not read them.
  const dbs = await sql`SELECT datname AS name FROM pg_database WHERE NOT datistemplate AND datname <> 'postgres' ORDER BY datname`;
  const databases = await Promise.all(
    dbs.map(async (d) => {
      try {
        const [r] = await sql`SELECT pg_database_size(${d.name}::text)::float8 AS s`;
        return { name: d.name as string, sizeBytes: r.s as number };
      } catch {
        return { name: d.name as string, sizeBytes: null };
      }
    }),
  );
  const list = await sql`SELECT c.relname AS name, pg_total_relation_size(c.oid)::float8 AS "sizeBytes"
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' ORDER BY pg_total_relation_size(c.oid) DESC`;
  // Exact row counts; the tables are small. Names come from the catalog and are quoted as identifiers.
  const tables = await Promise.all(
    list.map(async (t) => {
      const [{ n }] = await sql.query(`SELECT count(*)::float8 AS n FROM public."${String(t.name).replace(/"/g, '""')}"`);
      return { name: t.name as string, rows: n as number, sizeBytes: t.sizeBytes as number };
    }),
  );
  return { ...(base as Omit<DbStats, "databases" | "tables">), databases, tables };
}

/** Deletes an account. Plans, topics, study logs, timers and login codes go with it (ON DELETE CASCADE). */
export async function deleteUser(id: string): Promise<string | null> {
  if (!UUID.test(id)) return null;
  const rows = await sql`DELETE FROM users WHERE id = ${id} RETURNING email::text AS email`;
  return (rows[0]?.email as string) ?? null;
}

export type LearnPeriod = {
  newUsers: number;
  newUsersPrev: number;
  active: number;
  activePrev: number;
  studyHours: number;
  studyHoursPrev: number;
  totalUsers: number;
  /** Total real users at the end of each day of the period (for the growth line). */
  cumulative: { day: string; views: number }[];
  signups: { day: string; views: number }[];
};

/** Invicly Learn growth for the last `days` days compared with the period before (test accounts excluded). */
export async function learnPeriod(days: number): Promise<LearnPeriod> {
  const real = `email::text NOT ILIKE '${TEST_EMAIL}'`;
  const [r] = await sql.query(
    `SELECT
       (SELECT count(*) FROM users WHERE ${real} AND created_at > now() - make_interval(days => $1))::int AS "newUsers",
       (SELECT count(*) FROM users WHERE ${real} AND created_at <= now() - make_interval(days => $1) AND created_at > now() - make_interval(days => 2 * $1))::int AS "newUsersPrev",
       (SELECT count(DISTINCT user_id) FROM study_logs WHERE created_at > now() - make_interval(days => $1))::int AS active,
       (SELECT count(DISTINCT user_id) FROM study_logs WHERE created_at <= now() - make_interval(days => $1) AND created_at > now() - make_interval(days => 2 * $1))::int AS "activePrev",
       (SELECT coalesce(sum(minutes), 0) FROM study_logs WHERE created_at > now() - make_interval(days => $1))::float8 / 60 AS "studyHours",
       (SELECT coalesce(sum(minutes), 0) FROM study_logs WHERE created_at <= now() - make_interval(days => $1) AND created_at > now() - make_interval(days => 2 * $1))::float8 / 60 AS "studyHoursPrev",
       (SELECT count(*) FROM users WHERE ${real})::int AS "totalUsers"`,
    [days],
  );
  const signups = (await sql.query(
    `SELECT d::date::text AS day, count(u.id)::int AS views
     FROM generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - ($1::int - 1), (now() AT TIME ZONE 'Asia/Kolkata')::date, interval '1 day') AS d
     LEFT JOIN users u ON (u.created_at AT TIME ZONE 'Asia/Kolkata')::date = d::date AND u.${real}
     GROUP BY d ORDER BY d`,
    [days],
  )) as { day: string; views: number }[];
  let running = (r.totalUsers as number) - signups.reduce((s, d) => s + d.views, 0);
  const cumulative = signups.map((d) => ({ day: d.day, views: (running += d.views) }));
  return { ...(r as Omit<LearnPeriod, "cumulative" | "signups">), signups, cumulative };
}
