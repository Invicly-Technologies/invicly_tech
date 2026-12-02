import { NextResponse, type NextRequest } from "next/server";

/**
 * One address for the whole site: invicly.com redirects to www.invicly.com (the canonical host) with the exact
 * same path and query, in one hop, so search engines index a single copy instead of splitting ranking.
 */
export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase();
  if (host === "invicly.com") {
    const { pathname, search } = req.nextUrl;
    return NextResponse.redirect(`https://www.invicly.com${pathname}${search}`, 308);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
