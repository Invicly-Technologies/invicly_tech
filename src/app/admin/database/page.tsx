import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { dbStats } from "@/lib/admin-data";
import { DbError, errText, fmtBytes, fmtDate, fmtNum, PageHead, Stats } from "../ui";

export const metadata: Metadata = { title: "Database" };

/** Disk of the free-tier database server (GCE e2-micro, 30 GB standard disk). */
const DISK_BYTES = 30 * 1024 ** 3;

const TABLE_NOTES: Record<string, string> = {
  users: "Invicly Learn accounts",
  plans: "Study plans",
  plan_items: "Topics inside plans",
  plan_subtopics: "Subtopics inside plan topics",
  plan_links: "Links users added to topics",
  study_logs: "Logged study sessions",
  active_timers: "Study timers running now",
  auth_codes: "Email verification and password reset codes",
  site_product_visibility: "Products shown or hidden (admin)",
  site_page_views: "Page views per day",
  site_seo_overrides: "Post SEO changed in admin",
};

export default async function AdminDatabase() {
  await requireAdmin();
  let db;
  try {
    db = await dbStats();
  } catch (err) {
    return (
      <>
        <PageHead title="Database" />
        <DbError error={errText(err)} />
      </>
    );
  }
  const allDbs = db.databases.reduce((s, d) => s + (d.sizeBytes ?? 0), 0);
  const totalRows = db.tables.reduce((s, t) => s + t.rows, 0);

  return (
    <>
      <PageHead title="Database" intro={`${db.version}, on the Invicly database server in Google Cloud. Backed up every night at 02:00 India time, kept for 14 days.`} />

      <Stats
        items={[
          { label: "This site's data", value: fmtBytes(db.sizeBytes), note: `${fmtNum(totalRows)} rows in ${db.tables.length} tables` },
          { label: "All databases", value: fmtBytes(allDbs), note: `${((allDbs / DISK_BYTES) * 100).toFixed(1)}% of the 30 GB disk` },
          { label: "Connections", value: `${db.connections} / ${db.maxConnections}`, note: "open now, all apps" },
          { label: "Running since", value: fmtDate(db.startedAt), note: fmtDate(db.startedAt, true) },
        ]}
      />

      <section className="mt-12">
        <h2 className="iv-label">Databases on the server</h2>
        <ul className="mt-4 divide-y divide-iv-line border-y border-iv-line">
          {db.databases.map((d) => (
            <li key={d.name} className="flex items-center justify-between gap-4 py-3 text-sm">
              <span className="font-mono">
                {d.name}
                {d.name === db.database && <span className="ml-2 font-sans text-iv-muted">(this site)</span>}
              </span>
              <span className="tabular-nums text-iv-text2">{fmtBytes(d.sizeBytes)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="iv-label">Tables in {db.database}</h2>
        <div className="mt-4 hidden grid-cols-12 gap-4 border-b border-iv-line pb-2 md:grid">
          <span className="iv-label col-span-7">Table</span>
          <span className="iv-label col-span-3 text-right">Rows</span>
          <span className="iv-label col-span-2 text-right">Size</span>
        </div>
        <ul className="divide-y divide-iv-line border-b border-iv-line max-md:mt-4 max-md:border-t">
          {db.tables.map((t) => (
            <li key={t.name} className="grid grid-cols-2 gap-x-4 gap-y-1 py-3 text-sm md:grid-cols-12 md:items-center">
              <div className="col-span-2 min-w-0 md:col-span-7">
                <p className="truncate font-mono">{t.name}</p>
                {TABLE_NOTES[t.name] && <p className="truncate text-iv-text2">{TABLE_NOTES[t.name]}</p>}
              </div>
              <p className="tabular-nums text-iv-text2 md:col-span-3 md:text-right">
                {fmtNum(t.rows)}
                <span className="text-iv-muted md:hidden"> rows</span>
              </p>
              <p className="text-right tabular-nums text-iv-text2 md:col-span-2">{fmtBytes(t.sizeBytes)}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
