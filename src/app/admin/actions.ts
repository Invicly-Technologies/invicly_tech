"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { products, type ProductSlug } from "@/data/products";
import { adminConfigured, checkCredentials, createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/admin-auth";
import { VISIBILITY_TAG, writeVisibility } from "@/lib/product-visibility";
import { getPost, postHref } from "@/data/learn/blog";
import { deleteUser, getUser } from "@/lib/admin-data";
import { AUDIENCES, logBroadcast, mailReady, recipients, sendOne, sendToAll, type Audience } from "@/lib/admin-mail";
import { saveSeoOverride, SEO_TAG, splitKeywords } from "@/lib/seo-overrides";

export type LoginState = { error: string } | undefined;

// Failed logins per client address: 5 tries, then a 15 minute wait. In memory, so per server instance.
const LIMIT = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { n: number; until: number }>();

async function clientKey() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
}

export async function adminLogin(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!adminConfigured()) return { error: "Admin login is not set up on this server (ADMIN_EMAIL and ADMIN_PASSWORD_HASH)." };
  const key = await clientKey();
  const now = Date.now();
  const f = failures.get(key);
  if (f && f.n >= LIMIT && f.until > now) {
    return { error: `Too many attempts. Try again in ${Math.ceil((f.until - now) / 60000)} minutes.` };
  }
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!(await checkCredentials(email, password))) {
    const n = f && f.until > now ? f.n + 1 : 1;
    failures.set(key, { n, until: now + WINDOW_MS });
    return { error: "Wrong email or password." };
  }
  failures.delete(key);
  await createAdminSession();
  redirect("/admin/");
}

export async function adminLogout() {
  await destroyAdminSession();
  redirect("/admin/login/");
}

export async function setProductVisibility(form: FormData) {
  await requireAdmin();
  const slug = String(form.get("slug") ?? "") as ProductSlug;
  if (!products.some((p) => p.slug === slug)) throw new Error("Unknown product");
  await writeVisibility(slug, form.get("visible") === "1");
  // Refresh every cached page that lists products: home, products, footer, sitemap and the rest.
  revalidateTag(VISIBILITY_TAG);
  revalidatePath("/", "layout");
}

export type SeoState = { ok?: string; error?: string } | undefined;

/** Saves (or with "clear", removes) the SEO settings of one blog post. */
export async function saveSeo(_prev: SeoState, form: FormData): Promise<SeoState> {
  await requireAdmin();
  const post = getPost(String(form.get("slug") ?? ""));
  if (!post) return { error: "Unknown post." };
  const path = postHref(post.slug);
  const reset = form.get("clear") === "1";
  const clean = (k: string, max: number) => (reset ? "" : String(form.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, max));
  const value = {
    title: clean("title", 120),
    description: clean("description", 320),
    keywords: splitKeywords(clean("keywords", 500)).join(", "),
    noindex: !reset && form.get("noindex") === "on",
  };
  try {
    await saveSeoOverride(path, value);
  } catch (err) {
    return { error: `Could not save: ${err instanceof Error ? err.message : String(err)}` };
  }
  revalidateTag(SEO_TAG);
  revalidatePath(path);
  revalidatePath("/sitemap.xml");
  revalidatePath(`/admin/posts/${post.slug}/`);
  const empty = !value.title && !value.description && !value.keywords && !value.noindex;
  return { ok: empty ? "Using the built-in values again." : "Saved. The live post updates within five minutes." };
}

export type DeleteState = { error: string } | undefined;

/** Deletes a Learn account after the admin types its email address to confirm. */
export async function deleteUserAction(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const typed = String(form.get("confirm") ?? "").trim().toLowerCase();
  let email: string | null;
  try {
    const user = await getUser(id);
    if (!user) return { error: "This account no longer exists." };
    if (typed !== user.email.toLowerCase()) return { error: "The email you typed does not match this account." };
    email = await deleteUser(id);
  } catch (err) {
    return { error: `Could not delete: ${err instanceof Error ? err.message : String(err)}` };
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/users/?deleted=${encodeURIComponent(email ?? "")}`);
}

export type EmailState = { ok?: string; error?: string } | undefined;

/** "test" sends the message to the admin only; "all" sends it to every chosen user, one email each. */
export async function sendEmailAction(_prev: EmailState, form: FormData): Promise<EmailState> {
  const admin = await requireAdmin();
  const subject = String(form.get("subject") ?? "").replace(/\s+/g, " ").trim().slice(0, 150);
  const body = String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim().slice(0, 10000);
  const audience = (String(form.get("audience")) in AUDIENCES ? String(form.get("audience")) : "real") as Audience;
  if (subject.length < 3) return { error: "Write a subject." };
  if (body.length < 10) return { error: "Write a message." };
  if (!mailReady) return { error: "Email is not set up on this server (SMTP_HOST, SMTP_USER, SMTP_PASS)." };
  try {
    if (form.get("mode") === "test") {
      await sendOne(admin, "", subject, body);
      return { ok: `Test sent to ${admin}. Check it, then send to everyone.` };
    }
    if (form.get("checked") !== "on") return { error: "Send yourself a test first and tick the box to confirm you checked it." };
    const list = await recipients(audience);
    if (!list.length) return { error: "No users to send to." };
    const failed = await sendToAll(list, subject, body);
    await logBroadcast(subject, audience, list.length - failed.length, failed.length, admin);
    revalidatePath("/admin/email/");
    return failed.length
      ? { error: `Sent to ${list.length - failed.length} of ${list.length}. Failed: ${failed.join(", ")}` }
      : { ok: `Sent to ${list.length} ${list.length === 1 ? "person" : "people"}.` };
  } catch (err) {
    return { error: `Could not send: ${err instanceof Error ? err.message : String(err)}` };
  }
}
