import "server-only";
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/learn/db";

/**
 * SEO settings changed on /admin/posts, keyed by page path (e.g. "/blog/what-is-docker/"). An empty field keeps
 * the page's built-in value. Pages read them through getSeoOverride (cached, refreshed when an admin saves).
 */
export type SeoOverride = { title: string; description: string; keywords: string; noindex: boolean; updatedAt: string };
export const SEO_TAG = "seo-overrides";

let tableReady: Promise<void> | null = null;
function ensureTable() {
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS site_seo_overrides (
      path text PRIMARY KEY,
      title text NOT NULL DEFAULT '',
      description text NOT NULL DEFAULT '',
      keywords text NOT NULL DEFAULT '',
      noindex boolean NOT NULL DEFAULT false,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`
    .then(() => undefined)
    .catch((err: { code?: string }) => {
      if (err?.code === "23505" || err?.code === "42P07") return;
      tableReady = null;
      throw err;
    });
  return tableReady;
}

/** Uncached, for the admin screens. Empty until the first save creates the table. */
export async function readSeoOverrides(): Promise<Record<string, SeoOverride>> {
  try {
    const rows = await sql`SELECT path, title, description, keywords, noindex, updated_at::text AS updated_at FROM site_seo_overrides`;
    return Object.fromEntries(
      rows.map((r) => [r.path, { title: r.title, description: r.description, keywords: r.keywords, noindex: r.noindex, updatedAt: r.updated_at }]),
    );
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return {};
    throw err;
  }
}

export async function saveSeoOverride(path: string, v: Omit<SeoOverride, "updatedAt">) {
  await ensureTable();
  if (!v.title && !v.description && !v.keywords && !v.noindex) {
    await sql`DELETE FROM site_seo_overrides WHERE path = ${path}`;
    return;
  }
  await sql`INSERT INTO site_seo_overrides (path, title, description, keywords, noindex, updated_at)
            VALUES (${path}, ${v.title}, ${v.description}, ${v.keywords}, ${v.noindex}, now())
            ON CONFLICT (path) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description,
              keywords = EXCLUDED.keywords, noindex = EXCLUDED.noindex, updated_at = now()`;
}

const cached = unstable_cache(
  async (): Promise<Record<string, SeoOverride>> => {
    if (!process.env.DATABASE_URL) return {};
    try {
      return await readSeoOverrides();
    } catch (err) {
      console.error("seo overrides: using built-in values", err);
      return {};
    }
  },
  ["seo-overrides"],
  { tags: [SEO_TAG], revalidate: 300 },
);

export const getSeoOverrides = cached;
export async function getSeoOverride(path: string): Promise<SeoOverride | null> {
  return (await cached())[path] ?? null;
}

export const splitKeywords = (s: string) =>
  s
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
