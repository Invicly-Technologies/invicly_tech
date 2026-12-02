"use server";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import {
  IMAGE_TYPES,
  LIMITS,
  SHOWCASE_TAG,
  capturePreview,
  cleanUrl,
  createShowcase,
  deleteShowcase,
  getShowcaseItem,
  moveShowcase,
  setShowcaseImage,
  setShowcaseVisible,
  updateShowcase,
  type ShowcaseFields,
} from "@/lib/showcase";

export type WorkState = { ok?: string; error?: string } | undefined;

const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function fields(form: FormData): ShowcaseFields | string {
  const name = text(form, "name", LIMITS.name);
  const url = cleanUrl(String(form.get("url") ?? ""));
  if (name.length < 2) return "Give the site a name.";
  if (!url) return "Enter a valid web address, for example https://example.com.";
  return {
    name,
    url,
    category: text(form, "category", LIMITS.category),
    description: String(form.get("description") ?? "").trim().slice(0, LIMITS.description),
    visible: form.get("visible") === "on",
  };
}

/** Refresh the public pages that show the sites. */
function refresh() {
  revalidateTag(SHOWCASE_TAG);
  revalidatePath("/work/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/work/", "layout");
}

/** Reads an uploaded preview from the form, or returns an error message. Null when no file was chosen. */
async function uploaded(form: FormData): Promise<{ data: Buffer; type: string } | string | null> {
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) return null;
  if (!IMAGE_TYPES.includes(file.type)) return "The preview must be a PNG, JPEG or WebP image.";
  if (file.size > LIMITS.imageBytes) return "The preview image must be 3 MB or smaller.";
  return { data: Buffer.from(await file.arrayBuffer()), type: file.type };
}

export async function addSite(_prev: WorkState, form: FormData): Promise<WorkState> {
  await requireAdmin();
  const f = fields(form);
  if (typeof f === "string") return { error: f };
  const img = await uploaded(form);
  if (typeof img === "string") return { error: img };
  let id: number;
  try {
    id = await createShowcase(f);
    if (img) await setShowcaseImage(id, img.data, img.type, "upload");
    else if (form.get("capture") === "on") {
      const shot = await capturePreview(f.url);
      if (shot) await setShowcaseImage(id, shot.data, shot.type, shot.source);
    }
  } catch (err) {
    return { error: `Could not save: ${err instanceof Error ? err.message : String(err)}` };
  }
  refresh();
  redirect(`/admin/work/${id}/?added=1`);
}

export async function saveSite(_prev: WorkState, form: FormData): Promise<WorkState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const f = fields(form);
  if (typeof f === "string") return { error: f };
  const img = await uploaded(form);
  if (typeof img === "string") return { error: img };
  try {
    if (!(await getShowcaseItem(id))) return { error: "This site no longer exists." };
    await updateShowcase(id, f);
    if (img) await setShowcaseImage(id, img.data, img.type, "upload");
  } catch (err) {
    return { error: `Could not save: ${err instanceof Error ? err.message : String(err)}` };
  }
  refresh();
  return { ok: f.visible ? "Saved. It shows on the Work page within a few minutes." : "Saved. It is hidden from the public site." };
}

export async function capturePreviewAction(_prev: WorkState, form: FormData): Promise<WorkState> {
  await requireAdmin();
  const item = await getShowcaseItem(Number(form.get("id")));
  if (!item) return { error: "This site no longer exists." };
  const shot = await capturePreview(item.url);
  if (!shot) return { error: "Could not capture a preview of this site. Upload a screenshot instead." };
  await setShowcaseImage(item.id, shot.data, shot.type, shot.source);
  refresh();
  return { ok: shot.source === "screenshot" ? "New screenshot captured." : "Used the site's own sharing image (a screenshot was not available)." };
}

export async function removePreview(form: FormData) {
  await requireAdmin();
  await setShowcaseImage(Number(form.get("id")), null, null, "");
  refresh();
}

export async function toggleSite(form: FormData) {
  await requireAdmin();
  await setShowcaseVisible(Number(form.get("id")), form.get("visible") === "1");
  refresh();
}

export async function moveSite(form: FormData) {
  await requireAdmin();
  await moveShowcase(Number(form.get("id")), form.get("dir") === "up" ? "up" : "down");
  refresh();
}

export async function deleteSite(_prev: WorkState, form: FormData): Promise<WorkState> {
  await requireAdmin();
  const item = await getShowcaseItem(Number(form.get("id")));
  if (!item) return { error: "This site no longer exists." };
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== item.name.toLowerCase()) return { error: "Type the site name exactly to confirm." };
  await deleteShowcase(item.id);
  refresh();
  redirect(`/admin/work/?deleted=${encodeURIComponent(item.name)}`);
}
