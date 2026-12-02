"use client";
import { useActionState, useState } from "react";
import { capturePreviewAction, deleteSite, type WorkState } from "../actions";
import { SubmitButton } from "../../SubmitButton";

export function CapturePreview({ id }: { id: number }) {
  const [state, action, pending] = useActionState<WorkState, FormData>(capturePreviewAction, undefined);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="iv-btn iv-btn-secondary !min-h-11 disabled:opacity-60">
        {pending ? "Capturing… (up to a minute)" : "Capture a new screenshot"}
      </button>
      {state?.error && (
        <p role="alert" className="iv-err text-sm">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-iv-forest">
          {state.ok}
        </p>
      )}
    </form>
  );
}

export function DeleteSite({ id, name }: { id: number; name: string }) {
  const [state, action] = useActionState<WorkState, FormData>(deleteSite, undefined);
  const [typed, setTyped] = useState("");
  const ok = typed.trim().toLowerCase() === name.toLowerCase();
  return (
    <form action={action} className="mt-6 grid max-w-xl gap-4">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor="del-confirm" className="lbl">
          Type <span className="font-mono">{name}</span> to confirm
        </label>
        <input id="del-confirm" name="confirm" className="fld" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </div>
      {state?.error && (
        <p role="alert" className="iv-alert rounded-md border px-4 py-3 text-sm">
          {state.error}
        </p>
      )}
      <div>
        {ok ? (
          <SubmitButton className="iv-btn iv-btn-primary !min-h-11">Remove site</SubmitButton>
        ) : (
          <button type="button" disabled className="iv-btn iv-btn-secondary !min-h-11 opacity-60">
            Remove site
          </button>
        )}
      </div>
    </form>
  );
}
