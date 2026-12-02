import { createHash } from "node:crypto";
import { isTrackable, recordView, recordVisit } from "@/lib/page-views";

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

/**
 * Anonymous visitor id: a hash of the address and browser with a secret and today's date (India time). It
 * changes every day and cannot be turned back into an address, so it counts unique visitors per day without
 * cookies or stored personal data.
 */
function visitorId(ip: string, ua: string) {
  const day = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.LEARN_AUTH_SECRET || "invicly";
  return createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 16);
}

const deviceOf = (ua: string) => (/ipad|tablet|kindle|silk/i.test(ua) ? "Tablet" : /mobi|android|iphone|ipod/i.test(ua) ? "Mobile" : "Desktop");

/** Group referrers into readable sources; no referrer means a direct visit (typed, bookmark or app). */
function sourceOf(host: string) {
  if (!host) return "Direct";
  const known: [RegExp, string][] = [
    [/(^|\.)google\./, "Google"],
    [/(^|\.)bing\.com$/, "Bing"],
    [/duckduckgo\.com$/, "DuckDuckGo"],
    [/(^|\.)yahoo\./, "Yahoo"],
    [/(chatgpt\.com|openai\.com)$/, "ChatGPT"],
    [/perplexity\.ai$/, "Perplexity"],
    [/(linkedin\.com|lnkd\.in)$/, "LinkedIn"],
    [/(facebook\.com|fb\.com|messenger\.com)$/, "Facebook"],
    [/instagram\.com$/, "Instagram"],
    [/(t\.co|twitter\.com|x\.com)$/, "X"],
    [/(youtube\.com|youtu\.be)$/, "YouTube"],
    [/whatsapp\.(com|net)$/, "WhatsApp"],
    [/github\.com$/, "GitHub"],
    [/reddit\.com$/, "Reddit"],
    [/invicly\.com$/, "Invicly apps"],
  ];
  return known.find(([re]) => re.test(host))?.[1] ?? host;
}

/** Country code from Cloudflare when traffic passes through its proxy; empty otherwise. */
function countryOf(req: Request) {
  const c = (req.headers.get("cf-ipcountry") ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : "";
}

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!process.env.DATABASE_URL || BOT.test(req.headers.get("user-agent") ?? "")) return done();
  let path = "";
  let ref = "";
  try {
    const body = (await req.json()) as { path?: unknown; ref?: unknown };
    path = typeof body.path === "string" ? body.path.slice(0, 200) : "";
    ref = typeof body.ref === "string" && /^[a-z0-9.-]{1,100}$/i.test(body.ref) ? body.ref.toLowerCase() : "";
  } catch {
    return done();
  }
  if (!path.endsWith("/")) path += "/";
  if (!isTrackable(path)) return done();
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] || "local").trim();
  if (limited(ip)) return done();
  try {
    const ua = req.headers.get("user-agent") ?? "";
    await recordView(path);
    await recordVisit(path, { visitor: visitorId(ip, ua), source: sourceOf(ref), device: deviceOf(ua), country: countryOf(req) });
  } catch (err) {
    console.error("page view not recorded", err);
  }
  return done();
}
