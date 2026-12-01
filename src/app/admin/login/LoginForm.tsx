"use client";
import { useActionState } from "react";
import { adminLogin, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(adminLogin, undefined);
  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="lbl">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="fld" />
      </div>
      <div>
        <label htmlFor="password" className="lbl">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="fld" />
      </div>
      {state?.error && (
        <p role="alert" className="iv-alert rounded-md border px-3.5 py-2.5 text-sm">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="iv-btn iv-btn-primary w-full justify-center disabled:opacity-60">
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
