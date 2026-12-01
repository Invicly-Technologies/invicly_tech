import "server-only";
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/learn/db";
import { products, type Product, type ProductSlug } from "@/data/products";

/**
 * Which products the public site shows. Admins switch them on /admin; the choice lives in Neon.
 * Without a database (builds, local dev without DATABASE_URL) or when it cannot be reached,
 * DEFAULT_HIDDEN applies.
 */
export const DEFAULT_HIDDEN: readonly ProductSlug[] = ["kivo"];
export const VISIBILITY_TAG = "product-visibility";

let tableReady: Promise<void> | null = null;

/** Creates the table once per server. Parallel CREATE TABLE IF NOT EXISTS calls can still collide in Postgres
 *  ("duplicate key ... pg_type_typname_nsp_index"); that only means another request created it first. */
function ensureTable() {
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS site_product_visibility (
      slug text PRIMARY KEY,
      visible boolean NOT NULL,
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

/** Uncached read for the admin screen. Throws when the database is not reachable. */
export async function readVisibility(): Promise<Record<ProductSlug, boolean>> {
  await ensureTable();
  const rows = (await sql`SELECT slug, visible FROM site_product_visibility`) as { slug: string; visible: boolean }[];
  const saved = new Map(rows.map((r) => [r.slug, r.visible]));
  return Object.fromEntries(products.map((p) => [p.slug, saved.get(p.slug) ?? !DEFAULT_HIDDEN.includes(p.slug)])) as Record<ProductSlug, boolean>;
}

export async function writeVisibility(slug: ProductSlug, visible: boolean) {
  await ensureTable();
  await sql`INSERT INTO site_product_visibility (slug, visible, updated_at) VALUES (${slug}, ${visible}, now())
            ON CONFLICT (slug) DO UPDATE SET visible = EXCLUDED.visible, updated_at = now()`;
}

const hiddenSlugs = unstable_cache(
  async (): Promise<ProductSlug[]> => {
    if (!process.env.DATABASE_URL) return [...DEFAULT_HIDDEN];
    try {
      const v = await readVisibility();
      return products.filter((p) => !v[p.slug]).map((p) => p.slug);
    } catch (err) {
      console.error("product visibility: falling back to defaults", err);
      return [...DEFAULT_HIDDEN];
    }
  },
  ["product-visibility"],
  { tags: [VISIBILITY_TAG], revalidate: 60 },
);

/** Products the public site shows, in their usual order. */
export async function getVisibleProducts(): Promise<Product[]> {
  const hidden = await hiddenSlugs();
  return products.filter((p) => !hidden.includes(p.slug));
}

export async function isProductVisible(slug: ProductSlug): Promise<boolean> {
  return !(await hiddenSlugs()).includes(slug);
}

/** "Flow", "Flow and Spendly", "Flow, Spendly and Unreel". */
export function listNames(items: { name: string }[]): string {
  const n = items.map((i) => i.name);
  return n.length <= 1 ? (n[0] ?? "") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** 3 -> "three"; falls back to digits past ten. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}
