import "server-only";
import { unstable_cache } from "next/cache";
import { sql } from "@/lib/learn/db";

/**
 * Demo and client sites shown on /work/, managed on /admin/work/. The preview image is stored in the
 * database (so the public page never depends on a screenshot service) and served by /work/preview/<id>/.
 */
export type ShowcaseItem = {
  id: number;
  name: string;
  url: string;
  category: string;
  description: string;
  visible: boolean;
  position: number;
  hasImage: boolean;
  imageSource: string;
  updatedAt: string;
};
export const SHOWCASE_TAG = "showcase";
export const LIMITS = { name: 80, url: 300, category: 60, description: 400, imageBytes: 3 * 1024 * 1024 };
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

let tableReady: Promise<void> | null = null;
function ensureTable() {
  tableReady ??= sql`CREATE TABLE IF NOT EXISTS site_showcase (
      id serial PRIMARY KEY,
      name text NOT NULL,
      url text NOT NULL,
      category text NOT NULL DEFAULT '',
      description text NOT NULL DEFAULT '',
      visible boolean NOT NULL DEFAULT true,
      position integer NOT NULL DEFAULT 0,
      image bytea,
      image_type text,
      image_source text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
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

const COLS = `id, name, url, category, description, visible, position, image IS NOT NULL AS "hasImage",
  image_source AS "imageSource", updated_at::text AS "updatedAt"`;

/** Every item, for the admin screens. Empty until the first item creates the table. */
export async function listShowcase(): Promise<ShowcaseItem[]> {
  try {
    return (await sql.query(`SELECT ${COLS} FROM site_showcase ORDER BY position, id`)) as ShowcaseItem[];
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return [];
    throw err;
  }
}

export async function getShowcaseItem(id: number): Promise<ShowcaseItem | null> {
  const all = await listShowcase();
  return all.find((x) => x.id === id) ?? null;
}

/** Visible items for the public site, cached and refreshed when an admin changes something. */
export const getVisibleShowcase = unstable_cache(
  async (): Promise<ShowcaseItem[]> => {
    if (!process.env.DATABASE_URL) return [];
    try {
      return (await listShowcase()).filter((x) => x.visible);
    } catch (err) {
      console.error("showcase: showing nothing", err);
      return [];
    }
  },
  ["showcase"],
  { tags: [SHOWCASE_TAG], revalidate: 300 },
);

export async function getShowcaseImage(id: number): Promise<{ data: Buffer; type: string; visible: boolean } | null> {
  try {
    const [r] = await sql`SELECT image, image_type, visible FROM site_showcase WHERE id = ${id} AND image IS NOT NULL`;
    return r ? { data: r.image as Buffer, type: r.image_type as string, visible: r.visible as boolean } : null;
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return null;
    throw err;
  }
}

export type ShowcaseFields = { name: string; url: string; category: string; description: string; visible: boolean };

export async function createShowcase(f: ShowcaseFields): Promise<number> {
  await ensureTable();
  const [r] = await sql`INSERT INTO site_showcase (name, url, category, description, visible, position)
    VALUES (${f.name}, ${f.url}, ${f.category}, ${f.description}, ${f.visible}, (SELECT coalesce(max(position), 0) + 1 FROM site_showcase))
    RETURNING id`;
  return r.id as number;
}

export async function updateShowcase(id: number, f: ShowcaseFields) {
  await sql`UPDATE site_showcase SET name = ${f.name}, url = ${f.url}, category = ${f.category}, description = ${f.description},
    visible = ${f.visible}, updated_at = now() WHERE id = ${id}`;
}

export async function setShowcaseVisible(id: number, visible: boolean) {
  await sql`UPDATE site_showcase SET visible = ${visible}, updated_at = now() WHERE id = ${id}`;
}

export async function deleteShowcase(id: number) {
  await sql`DELETE FROM site_showcase WHERE id = ${id}`;
}

export async function setShowcaseImage(id: number, data: Buffer | null, type: string | null, source: string) {
  await sql`UPDATE site_showcase SET image = ${data}, image_type = ${type}, image_source = ${source}, updated_at = now() WHERE id = ${id}`;
}

/** Swaps an item with its neighbour above or below. */
export async function moveShowcase(id: number, dir: "up" | "down") {
  const all = await listShowcase();
  const i = all.findIndex((x) => x.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  const order = all.map((x) => x.id);
  [order[i], order[j]] = [order[j], order[i]];
  await sql.transaction(order.map((itemId, pos) => sql`UPDATE site_showcase SET position = ${pos + 1} WHERE id = ${itemId}`));
}

/** Accepts only http(s) addresses; returns the normalised URL or null. */
export function cleanUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s || s.length > LIMITS.url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * Captures a preview of a live site: a screenshot from the Microlink API (free, no key, about 50 a day), or
 * the site's own og:image as a fallback. Returns null when neither works.
 */
export async function capturePreview(url: string): Promise<{ data: Buffer; type: string; source: string } | null> {
  const get = async (u: string, ms: number) => {
    const r = await fetch(u, { signal: AbortSignal.timeout(ms), headers: { "user-agent": "InviclyPreviewBot/1.0 (+https://www.invicly.com/work/)" } });
    if (!r.ok) throw new Error(`${r.status}`);
    return r;
  };
  const image = async (u: string) => {
    const r = await get(u, 20000);
    const type = (r.headers.get("content-type") ?? "").split(";")[0].trim();
    const data = Buffer.from(await r.arrayBuffer());
    if (!IMAGE_TYPES.includes(type) || data.length < 500 || data.length > LIMITS.imageBytes) return null;
    return { data, type };
  };
  try {
    const api = `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false&viewport.width=1280&viewport.height=800&type=jpeg`;
    const j = (await (await get(api, 45000)).json()) as { data?: { screenshot?: { url?: string } } };
    const shot = j.data?.screenshot?.url;
    if (shot) {
      const img = await image(shot);
      if (img) return { ...img, source: "screenshot" };
    }
  } catch (err) {
    console.error("preview screenshot failed", url, err);
  }
  try {
    const html = await (await get(url, 15000)).text();
    const m = html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i) ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    if (m) {
      const img = await image(new URL(m[1], url).toString());
      if (img) return { ...img, source: "og:image" };
    }
  } catch (err) {
    console.error("preview og:image failed", url, err);
  }
  return null;
}
