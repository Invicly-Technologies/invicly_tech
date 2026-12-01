"use client";
import { useActionState, useState } from "react";
import { sendEmailAction, type EmailState } from "../actions";
import type { Audience } from "@/lib/admin-mail";

const DRAFT_SUBJECT = "Invicly Learn is live";
const DRAFT_BODY = `Invicly Learn is live and ready for you.

Your account, study plans and progress are all where you left them. Log in to pick up your plan, or start a new learning path:
https://www.invicly.com/learn/

The blog has visual guides for every topic in the paths:
https://www.invicly.com/blog/

Thanks for learning with us.
The Invicly team`;

export function EmailForm({ admin, audiences }: { admin: string; audiences: { key: Audience; label: string; count: number }[] }) {
  const [state, action, pending] = useActionState<EmailState, FormData>(sendEmailAction, undefined);
  const [audience, setAudience] = useState<Audience>("real");
  const count = audiences.find((a) => a.key === audience)?.count ?? 0;

  return (
    <form action={action} className="mt-8 grid max-w-3xl gap-6">
      <fieldset>
        <legend className="lbl">Send to</legend>
        <div className="mt-1 grid gap-1">
          {audiences.map((a) => (
            <label key={a.key} className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="radio"
                name="audience"
                value={a.key}
                checked={audience === a.key}
                onChange={() => setAudience(a.key)}
                className="h-5 w-5 shrink-0 accent-[var(--color-iv-forest)]"
              />
              {a.label} ({a.count})
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="subject" className="lbl">
          Subject
        </label>
        <input id="subject" name="subject" className="fld" maxLength={150} defaultValue={DRAFT_SUBJECT} required />
      </div>
      <div>
        <label htmlFor="body" className="lbl">
          Message
        </label>
        <textarea id="body" name="body" rows={12} className="fld" maxLength={10000} defaultValue={DRAFT_BODY} required />
        <p className="mt-1.5 text-[13px] text-iv-muted">
          Plain text. “Hi &lt;first name&gt;,” is added at the top, and a short footer at the bottom. Blank lines start new paragraphs; links become clickable.
        </p>
      </div>

      {state?.error && (
        <p role="alert" className="iv-alert rounded-md border px-4 py-3 text-sm">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-iv-forest">
          {state.ok}
        </p>
      )}

      <div className="grid gap-4 border-t border-iv-line pt-6">
        <div>
          <button type="submit" name="mode" value="test" disabled={pending} className="iv-btn iv-btn-secondary !min-h-11 disabled:opacity-60">
            {pending ? "Sending…" : `1. Send a test to ${admin}`}
          </button>
        </div>
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" name="checked" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-iv-forest)]" />
          <span>I received the test and it looks right.</span>
        </label>
        <div>
          <button type="submit" name="mode" value="all" disabled={pending || count === 0} className="iv-btn iv-btn-primary !min-h-11 disabled:opacity-60">
            {pending ? "Sending…" : `2. Send to ${count} ${count === 1 ? "person" : "people"}`}
          </button>
          <p className="mt-2 text-[13px] text-iv-muted">Takes a few seconds per 10 people. Keep this page open until it says it is done.</p>
        </div>
      </div>
    </form>
  );
}
