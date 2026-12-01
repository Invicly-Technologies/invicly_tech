import { isTrackable, recordView } from "@/lib/page-views";

export const dynamic = "force-dynamic";

/** Counts one page view, sent by ViewBeacon. Always answers 204 so it reveals nothing to scripts. */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pagespeed|python|curl|wget|httpclient/i;

// Best-effort limit per server instance: 120 views per 10 minutes per address.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 120;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!process.env.DATABASE_URL || BOT.test(req.headers.get("user-agent") ?? "")) return done();
  let path = "";
  try {
    const body = (await req.json()) as { path?: unknown };
    path = typeof body.path === "string" ? body.path.slice(0, 200) : "";
  } catch {
    return done();
  }
  if (!path.endsWith("/")) path += "/";
  if (!isTrackable(path)) return done();
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] || "local").trim();
  if (limited(ip)) return done();
  try {
    await recordView(path);
  } catch (err) {
    console.error("page view not recorded", err);
  }
  return done();
}
