"use client";
import { useActionState } from "react";
import { addSite, saveSite, type WorkState } from "./actions";
import { SubmitButton } from "../SubmitButton";

type Values = { id?: number; name: string; url: string; category: string; description: string; visible: boolean };
const EMPTY: Values = { name: "", url: "", category: "", description: "", visible: true };

/** Add or edit a showcase site. A new site can take an uploaded preview or have one captured automatically. */
export function SiteForm({ initial }: { initial?: Values }) {
  const editing = Boolean(initial?.id);
  const [state, action] = useActionState<WorkState, FormData>(editing ? saveSite : addSite, undefined);
  const v = initial ?? EMPTY;
  return (
    <form action={action} className="grid gap-5">
      {editing && <input type="hidden" name="id" value={v.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="w-name" className="lbl">
            Site name
          </label>
          <input id="w-name" name="name" className="fld" required maxLength={80} defaultValue={v.name} placeholder="Green Leaf Café" />
        </div>
        <div>
          <label htmlFor="w-cat" className="lbl">
            Type of business or site
          </label>
          <input id="w-cat" name="category" className="fld" maxLength={60} defaultValue={v.category} placeholder="Restaurant website" />
        </div>
      </div>
      <div>
        <label htmlFor="w-url" className="lbl">
          Web address
        </label>
        <input id="w-url" name="url" type="text" inputMode="url" autoComplete="url" spellCheck={false} className="fld" required maxLength={300} defaultValue={v.url} placeholder="https://example.com" />
      </div>
      <div>
        <label htmlFor="w-desc" className="lbl">
          About the site
        </label>
        <textarea
          id="w-desc"
          name="description"
          rows={3}
          className="fld"
          maxLength={400}
          defaultValue={v.description}
          placeholder="What we built and for whom, in one or two sentences."
        />
        <p className="mt-1.5 text-[13px] text-iv-muted">Shown under the preview on the Work page. Up to 400 characters.</p>
      </div>
      <div>
        <label htmlFor="w-image" className="lbl">
          {editing ? "Replace the preview image (optional)" : "Preview image (optional)"}
        </label>
        <input
          id="w-image"
          name="image"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="fld file:mr-3 file:rounded-md file:border-0 file:bg-iv-ink/10 file:px-3 file:py-1.5 file:text-sm file:text-iv-ink"
        />
        <p className="mt-1.5 text-[13px] text-iv-muted">A screenshot of the home page, PNG, JPEG or WebP, up to 3 MB. Wide images (16:10) look best.</p>
      </div>
      {!editing && (
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" name="capture" defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-iv-forest)]" />
          <span>
            No image? Capture a screenshot of the site automatically
            <span className="block text-iv-text2">Takes up to a minute. You can capture again or upload one later.</span>
          </span>
        </label>
      )}
      <label className="flex min-h-11 items-start gap-3 text-sm">
        <input type="checkbox" name="visible" defaultChecked={v.visible} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-iv-forest)]" />
        <span>
          Show on the public Work page
          <span className="block text-iv-text2">Untick to keep it saved but hidden.</span>
        </span>
      </label>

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
      <div>
        <SubmitButton className="iv-btn iv-btn-primary !min-h-11">{editing ? "Save changes" : "Add site"}</SubmitButton>
      </div>
    </form>
  );
}
