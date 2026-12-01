import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { paths } from "@/data/learn/paths";
import { requireAdmin } from "@/lib/admin-auth";
import { getUser } from "@/lib/admin-data";
import { DeleteUser } from "./DeleteUser";
import { Badge, DbError, errText, fmtDate, fmtMinutes, PageHead, Stats } from "../../ui";

export const metadata: Metadata = { title: "User" };

export default async function AdminUser({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  let u;
  try {
    u = await getUser(id);
  } catch (err) {
    return (
      <>
        <PageHead title="User" />
        <DbError error={errText(err)} />
      </>
    );
  }
  if (!u) notFound();
  const pathTitle = (slug: string) => paths.find((p) => p.slug === slug)?.title ?? slug;

  return (
    <>
      <Link href="/admin/users/" className="iv-link text-sm">
        ← All users
      </Link>
      <div className="mt-4">
        <PageHead title={u.name || u.email}>
          {u.verified ? <Badge tone="forest">Email verified</Badge> : <Badge>Email not verified</Badge>}
        </PageHead>
        <p className="mt-2 break-all text-[15px] text-iv-text2">
          <a href={`mailto:${u.email}`} className="iv-link">
            {u.email}
          </a>
          {u.timezone ? ` · ${u.timezone}` : ""}
        </p>
      </div>

      <Stats
        items={[
          { label: "Joined", value: fmtDate(u.createdAt), note: fmtDate(u.createdAt, true) },
          { label: "Last active", value: fmtDate(u.lastActive) },
          { label: "Study time", value: fmtMinutes(u.studyMinutes), note: `on ${u.studyDays} ${u.studyDays === 1 ? "day" : "days"}` },
          { label: "Plans", value: u.plans },
        ]}
      />

      <section className="mt-12">
        <h2 className="iv-label">Study plans</h2>
        {u.plansList.length ? (
          <ul className="mt-4 divide-y divide-iv-line border-y border-iv-line">
            {u.plansList.map((p) => {
              const pct = p.items ? Math.round((p.done / p.items) * 100) : 0;
              return (
                <li key={p.id} className="grid gap-2 py-4 text-sm sm:grid-cols-12 sm:items-center sm:gap-4">
                  <div className="min-w-0 sm:col-span-6">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="truncate text-iv-text2">
                      {pathTitle(p.pathSlug)} · started {fmtDate(p.startDate)}
                    </p>
                  </div>
                  <div className="sm:col-span-4">
                    <div className="h-1.5 overflow-hidden rounded-full bg-iv-line" aria-hidden="true">
                      <div className="h-full bg-iv-forest" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-[13px] text-iv-muted">
                      {p.done} of {p.items} topics done ({pct}%)
                    </p>
                  </div>
                  <p className="sm:col-span-2 sm:text-right">
                    <Badge tone={p.status === "active" ? "forest" : "muted"}>{p.status}</Badge>
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-iv-muted">No plans yet.</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="iv-label">Recent study logs</h2>
        {u.logs.length ? (
          <ul className="mt-4 divide-y divide-iv-line border-y border-iv-line">
            {u.logs.map((l, i) => (
              <li key={i} className="flex items-start justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate">{l.itemTitle || l.planTitle || "General study"}</p>
                  {l.note && <p className="mt-0.5 line-clamp-2 text-iv-text2">{l.note}</p>}
                </div>
                <p className="shrink-0 text-right text-iv-text2">
                  {fmtMinutes(l.minutes)}
                  <span className="block text-[13px] text-iv-muted">{fmtDate(l.logDate)}</span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-iv-muted">No study logged yet.</p>
        )}
      </section>

      <section className="mt-16 border-t border-iv-line pt-10">
        <h2 className="iv-h3">Delete account.</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-iv-text2">
          Removes this user and everything they saved: {u.plans} {u.plans === 1 ? "plan" : "plans"}, their topics and {fmtMinutes(u.studyMinutes)} of study logs.
          They can no longer log in. This cannot be undone, except by restoring a nightly backup of the whole database.
        </p>
        <DeleteUser id={u.id} email={u.email} />
      </section>
    </>
  );
}
