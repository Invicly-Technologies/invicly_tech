import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { AUDIENCES, listBroadcasts, mailReady, recipients, type Audience } from "@/lib/admin-mail";
import { Badge, DbError, errText, fmtDate, PageHead } from "../ui";
import { EmailForm } from "./EmailForm";

export const metadata: Metadata = { title: "Email" };

export default async function AdminEmail() {
  const admin = await requireAdmin();
  let data;
  try {
    const [real, verified, log] = await Promise.all([recipients("real"), recipients("verified"), listBroadcasts()]);
    data = { counts: { real: real.length, verified: verified.length } as Record<Audience, number>, log };
  } catch (err) {
    return (
      <>
        <PageHead title="Email users" />
        <DbError error={errText(err)} />
      </>
    );
  }

  return (
    <>
      <PageHead
        title="Email users"
        intro="Send an announcement to Invicly Learn users. Each person gets their own email from the Invicly Learn address, so nobody sees the other addresses. Test accounts (@example.com) are never included."
      />
      {!mailReady && (
        <p role="alert" className="iv-alert mt-8 rounded-md border px-4 py-3 text-sm">
          Email is not set up on this server (SMTP_HOST, SMTP_USER, SMTP_PASS). It works on the live site.
        </p>
      )}

      <EmailForm admin={admin} audiences={Object.entries(AUDIENCES).map(([k, label]) => ({ key: k as Audience, label, count: data.counts[k as Audience] }))} />

      <section className="mt-16 border-t border-iv-line pt-10">
        <h2 className="iv-label">Sent before</h2>
        {data.log.length ? (
          <ul className="mt-4 divide-y divide-iv-line border-y border-iv-line">
            {data.log.map((l, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span className="min-w-0 font-medium">{l.subject}</span>
                <span className="flex items-center gap-3 text-iv-text2">
                  {l.sent} sent
                  {l.failed > 0 && <Badge tone="warn">{l.failed} failed</Badge>}
                  <span className="text-iv-muted">{fmtDate(l.sentAt, true)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-iv-muted">Nothing sent yet.</p>
        )}
      </section>
    </>
  );
}
