"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, LogOut } from "lucide-react";
import { changePassword, forgotPassword, logout, updateName, type FormState } from "@/app/learn/actions";
import { clearSessionCache } from "@/components/learn/session";

function Status({ state }: { state: FormState }) {
  if (state?.error)
    return (
      <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p role="status" className="flex items-center gap-2 rounded-xl border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">
        <CheckCircle2 size={16} aria-hidden /> {state.ok}
      </p>
    );
  return null;
}

function Submit({ pending, children, disabled }: { pending: boolean; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" disabled={pending || disabled} className="btn btn-primary btn-sm disabled:opacity-60">
      {pending && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function NameForm({ name: initial }: { name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateName, undefined);
  const [name, setName] = useState(initial);
  // Let the header pick up the new name straight away.
  useEffect(() => {
    if (state?.ok) window.dispatchEvent(new Event("il-session-refresh"));
  }, [state]);
  const unchanged = name.trim() === initial.trim() && !state?.ok;
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="name" className="lbl">Name</label>
        <input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} className="fld" autoComplete="name" required maxLength={80} />
      </div>
      <Status state={state} />
      <Submit pending={pending} disabled={unchanged || !name.trim()}>Save name</Submit>
    </form>
  );
}

function PasswordField({ id, label, autoComplete, show }: { id: string; label: string; autoComplete: string; show: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="lbl">{label}</label>
      <input id={id} name={id} type={show ? "text" : "password"} className="fld" autoComplete={autoComplete} required minLength={id === "current" ? undefined : 8} maxLength={200} />
    </div>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, undefined);
  const [show, setShow] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-4">
      <PasswordField id="current" label="Current password" autoComplete="current-password" show={show} />
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField id="password" label="New password" autoComplete="new-password" show={show} />
        <PasswordField id="confirm" label="Confirm new password" autoComplete="new-password" show={show} />
      </div>
      <p className="text-xs text-quiet">At least 8 characters.</p>
      <Status state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <Submit pending={pending}>Change password</Submit>
        <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted hover:text-fg" aria-pressed={show}>
          {show ? <EyeOff size={15} aria-hidden /> : <Eye size={15} aria-hidden />} {show ? "Hide" : "Show"} passwords
        </button>
      </div>
    </form>
  );
}

/** Sends a reset code to the signed-in user's own address, then continues on the existing reset page. */
export function ForgotCurrentPassword({ email }: { email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(forgotPassword, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="email" value={email} />
      <p className="text-sm text-muted">
        We&apos;ll email a 6-digit code to <b className="break-all text-fg">{email}</b> so you can set a new password.
      </p>
      <Status state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-ghost btn-sm disabled:opacity-60">
          {pending && <Loader2 size={16} className="animate-spin" aria-hidden />} Email me a reset code
        </button>
        <Link href={`/learn/reset/?email=${encodeURIComponent(email)}`} className="text-sm font-semibold text-blue-light hover:text-fg" prefetch={false}>
          Already have a code?
        </Link>
      </div>
    </form>
  );
}

export function LogoutButton() {
  return (
    <form
      action={logout}
      onSubmit={() => {
        clearSessionCache();
        setTimeout(() => window.dispatchEvent(new Event("il-session-refresh")), 900);
      }}
    >
      <button type="submit" className="btn btn-ghost btn-sm">
        <LogOut size={16} aria-hidden /> Log out
      </button>
    </form>
  );
}
