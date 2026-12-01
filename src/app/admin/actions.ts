"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { products, type ProductSlug } from "@/data/products";
import { adminConfigured, checkCredentials, createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/admin-auth";
import { VISIBILITY_TAG, writeVisibility } from "@/lib/product-visibility";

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
