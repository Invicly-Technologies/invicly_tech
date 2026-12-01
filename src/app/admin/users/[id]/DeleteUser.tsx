"use client";
import { useActionState, useState } from "react";
import { deleteUserAction, type DeleteState } from "../../actions";
import { SubmitButton } from "../../SubmitButton";

/** Delete form: the button only works once the account's email is typed exactly. */
export function DeleteUser({ id, email }: { id: string; email: string }) {
  const [state, action] = useActionState<DeleteState, FormData>(deleteUserAction, undefined);
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === email.toLowerCase();
  return (
    <form action={action} className="mt-6 grid max-w-xl gap-4">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="confirm" className="lbl">
          Type <span className="break-all font-mono">{email}</span> to confirm
        </label>
        <input id="confirm" name="confirm" className="fld" autoComplete="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
      </div>
      {state?.error && (
        <p role="alert" className="iv-alert rounded-md border px-4 py-3 text-sm">
          {state.error}
        </p>
      )}
      <div>
        {matches ? (
          <SubmitButton className="iv-btn iv-btn-primary !min-h-11">Delete this account</SubmitButton>
        ) : (
          <button type="button" disabled className="iv-btn iv-btn-secondary !min-h-11 opacity-60">
            Delete this account
          </button>
        )}
      </div>
    </form>
  );
}
