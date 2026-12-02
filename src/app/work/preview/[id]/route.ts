import { getAdmin } from "@/lib/admin-auth";
import { getShowcaseImage } from "@/lib/showcase";

export const dynamic = "force-dynamic";

/** Preview image of one showcase site. Hidden sites' images are only shown to a logged-in admin. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number.parseInt((await params).id, 10);
  if (!Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });
  const img = await getShowcaseImage(id).catch(() => null);
  if (!img || (!img.visible && !(await getAdmin()))) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.type,
      // URLs carry ?v=<updated time>, so a changed image gets a new URL and can be cached for long.
      "Cache-Control": img.visible ? "public, max-age=86400, stale-while-revalidate=604800" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
