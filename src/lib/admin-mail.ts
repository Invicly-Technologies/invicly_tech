import "server-only";
import { sql } from "@/lib/learn/db";
import { esc, mailConfigured, smtpUser, transport } from "@/lib/learn/mail";
import { TEST_EMAIL } from "@/lib/admin-data";

/**
 * Announcement emails from /admin/email to Invicly Learn users. Each person gets their own message (no shared
 * To/Bcc list). Test accounts (@example.com) are never included. Gmail allows about 500 recipients a day.
 */
export type Audience = "real" | "verified";
export const AUDIENCES: Record<Audience, string> = {
  real: "All real users",
  verified: "Real users with a verified email",
};
export const mailReady = mailConfigured;

export async function recipients(a: Audience): Promise<{ email: string; name: string }[]> {
  const verified = a === "verified" ? "AND email_verified_at IS NOT NULL" : "";
  return (await sql.query(
    `SELECT email::text AS email, coalesce(name, '') AS name FROM users
     WHERE email::text NOT ILIKE '${TEST_EMAIL}' ${verified} ORDER BY created_at`,
  )) as { email: string; name: string }[];
}

/** Plain text in, simple branded HTML out: blank lines make paragraphs, URLs become links. */
function render(subject: string, body: string, name: string) {
  const greeting = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  const footer = "You are getting this because you have an Invicly Learn account. Reply to this email if you would rather not get updates.";
  const text = `${greeting}\n\n${body}\n\n—\nInvicly Learn · https://www.invicly.com/learn/\n${footer}`;
  const para = (p: string) =>
    esc(p)
      .replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#2F6B53">${u}</a>`)
      .replace(/\n/g, "<br>");
  const paras = [greeting, ...body.split(/\n\s*\n/)].map((p) => `<p style="margin:0 0 16px">${para(p.trim())}</p>`).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F7F7F4;font-family:Arial,Helvetica,sans-serif;color:#141414">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:10px;border:1px solid #E4E4DE">
  <tr><td style="padding:28px 32px 8px;font-size:20px;font-weight:800">Invicly <span style="color:#2F6B53">Learn</span></td></tr>
  <tr><td style="padding:12px 32px 12px;font-size:15px;line-height:1.6">${paras}</td></tr>
  </table><p style="max-width:560px;font-size:12px;line-height:1.5;color:#6B6B66">${esc(footer)}<br><a href="https://www.invicly.com/learn/" style="color:#2F6B53">invicly.com/learn</a></p>
  </td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function sendOne(to: string, name: string, subject: string, body: string) {
  if (!transport) throw new Error("Email is not set up on this server (SMTP_HOST, SMTP_USER, SMTP_PASS).");
  await transport.sendMail({ from: `"Invicly Learn" <${smtpUser}>`, replyTo: smtpUser, to, ...render(subject, body, name) });
}

/** Sends one by one with a short pause, so Gmail does not throttle. Returns the addresses that failed. */
export async function sendToAll(list: { email: string; name: string }[], subject: string, body: string) {
  const failed: string[] = [];
  for (const r of list) {
    try {
      await sendOne(r.email, r.name, subject, body);
    } catch (err) {
      console.error("broadcast email failed", r.email, err);
      failed.push(r.email);
    }
    await new Promise((ok) => setTimeout(ok, 250));
  }
  return failed;
}

let tableReady: Promise<void> | null = null;
function ensureTable() {
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS site_email_log (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      subject text NOT NULL,
      audience text NOT NULL,
      sent integer NOT NULL,
      failed integer NOT NULL,
      sent_by text NOT NULL,
      sent_at timestamptz NOT NULL DEFAULT now()
    )`
    .then(() => undefined)
    .catch((err: { code?: string }) => {
      if (err?.code === "23505" || err?.code === "42P07") return;
      tableReady = null;
      throw err;
    });
  return tableReady;
}

export async function logBroadcast(subject: string, audience: Audience, sent: number, failed: number, by: string) {
  await ensureTable();
  await sql`INSERT INTO site_email_log (subject, audience, sent, failed, sent_by) VALUES (${subject}, ${audience}, ${sent}, ${failed}, ${by})`;
}

export async function listBroadcasts(): Promise<{ subject: string; audience: string; sent: number; failed: number; sentAt: Date }[]> {
  try {
    return (await sql`SELECT subject, audience, sent, failed, sent_at AS "sentAt" FROM site_email_log ORDER BY sent_at DESC LIMIT 20`) as never;
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return [];
    throw err;
  }
}
