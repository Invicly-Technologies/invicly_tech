import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { listUsers, USERS_PER_PAGE, type UserKind } from "@/lib/admin-data";
import { Badge, DbError, errText, fmtDate, fmtMinutes, fmtNum, PageHead, Pager } from "../ui";

export const metadata: Metadata = { title: "Users" };

const SORTS = { new: "Newest first", active: "Recently active", study: "Most study time" } as const;
type Sort = keyof typeof SORTS;
const KINDS: Record<UserKind, string> = { all: "All accounts", real: "Real users", test: "Test accounts (@example.com)" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const sort: Sort = sp.sort && sp.sort in SORTS ? (sp.sort as Sort) : "new";
  const kind: UserKind = sp.kind && sp.kind in KINDS ? (sp.kind as UserKind) : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  let result;
  try {
    result = await listUsers(q, page, sort, kind);
  } catch (err) {
    return (
      <>
        <PageHead title="Users" />
        <DbError error={errText(err)} />
      </>
    );
  }
  const pages = Math.max(1, Math.ceil(result.total / USERS_PER_PAGE));

  return (
    <>
      <PageHead
        title="Users"
        intro={`${fmtNum(result.total)} Invicly Learn ${result.total === 1 ? "account" : "accounts"}${kind === "real" ? " from real users" : kind === "test" ? " made by automated tests" : ""}${q ? ` matching “${q}”` : ""}. Last active is the latest study log or plan change.`}
      />

      {sp.deleted && (
        <p role="status" className="mt-6 rounded-md border border-iv-line px-4 py-3 text-sm">
          Deleted the account <span className="break-all font-medium">{sp.deleted}</span> and everything it saved.
        </p>
      )}

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor="q" className="lbl">
            Search email or name
          </label>
          <input id="q" name="q" type="search" defaultValue={q} className="fld" autoComplete="off" />
        </div>
        <div className="min-w-0 basis-52">
          <label htmlFor="kind" className="lbl">
            Show
          </label>
          <select id="kind" name="kind" defaultValue={kind} className="fld">
            {Object.entries(KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="basis-44">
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

      <div className="mt-8 hidden grid-cols-12 gap-4 border-b border-iv-line pb-2 md:grid">
        <span className="iv-label col-span-4">User</span>
        <span className="iv-label col-span-2">Joined</span>
        <span className="iv-label col-span-2">Last active</span>
        <span className="iv-label col-span-1 text-right">Plans</span>
        <span className="iv-label col-span-1 text-right">Study</span>
        <span className="iv-label col-span-2 text-right">Email</span>
      </div>
      <ul className="divide-y divide-iv-line border-b border-iv-line max-md:mt-6 max-md:border-t">
        {result.rows.map((u) => (
          <li key={u.id} className="grid grid-cols-2 gap-x-4 gap-y-1 py-4 text-sm md:grid-cols-12 md:items-center">
            <div className="col-span-2 min-w-0 md:col-span-4">
              <Link href={`/admin/users/${u.id}/`} className="iv-link block truncate font-medium">
                {u.email}
              </Link>
              <p className="truncate text-iv-text2">{u.name || "No name"}</p>
            </div>
            <p className="text-iv-text2 md:col-span-2">
              <span className="text-iv-muted md:hidden">Joined </span>
              {fmtDate(u.createdAt)}
            </p>
            <p className="text-iv-text2 md:col-span-2">
              <span className="text-iv-muted md:hidden">Active </span>
              {fmtDate(u.lastActive)}
            </p>
            <p className="tabular-nums text-iv-text2 md:col-span-1 md:text-right">
              <span className="text-iv-muted md:hidden">Plans </span>
              {u.plans}
            </p>
            <p className="tabular-nums text-iv-text2 md:col-span-1 md:text-right">
              <span className="text-iv-muted md:hidden">Study </span>
              {fmtMinutes(u.studyMinutes)}
            </p>
            <p className="col-span-2 md:text-right">{u.verified ? <Badge tone="forest">Verified</Badge> : <Badge>Not verified</Badge>}</p>
          </li>
        ))}
        {!result.rows.length && <li className="py-8 text-sm text-iv-muted">No users found.</li>}
      </ul>

      <Pager page={page} pages={pages} base="/admin/users/" params={{ q, kind: kind === "all" ? "" : kind, sort: sort === "new" ? "" : sort }} />
    </>
  );
}
