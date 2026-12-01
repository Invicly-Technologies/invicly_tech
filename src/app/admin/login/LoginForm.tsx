"use client";
import { useActionState } from "react";
import { adminLogin, type LoginState } from "../actions";

const field =
  "mt-1.5 block w-full min-h-12 rounded-md border border-iv-line-strong bg-transparent px-3.5 text-[15px] text-iv-ink outline-none focus:border-iv-ink";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(adminLogin, undefined);
  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="text-sm font-semibold">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={field} />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-semibold">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={field} />
      </div>
      {state?.error && (
        <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="iv-btn iv-btn-primary w-full justify-center disabled:opacity-60">
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
