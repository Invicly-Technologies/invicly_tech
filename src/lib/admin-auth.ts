import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

/**
 * One site admin, configured by environment variables (nothing is stored in the code):
 *   ADMIN_EMAIL          the admin's login email
 *   ADMIN_PASSWORD_HASH  bcrypt hash of the password, raw ("$2b$...") or base64 of it. Base64 avoids
 *                        "$" being expanded by .env loaders. Make one with:
 *                        node -e 'console.log(Buffer.from(require("bcryptjs").hashSync(process.argv[1],12)).toString("base64"))' 'new-password'
 *   ADMIN_SESSION_SECRET optional, 32+ chars; falls back to LEARN_AUTH_SECRET
 */
const COOKIE = "iv_admin";
const AUDIENCE = "invicly-admin";
const MAX_AGE = 60 * 60 * 8;
// Hash of a random string, compared against when no admin is configured so failed logins take the same time.
const DUMMY_HASH = "$2b$12$PXIslqwRD13TdaLGM9BpneXXImS.rjySoVneA.NowKDsbqVZQFvJq";

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.LEARN_AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET or LEARN_AUTH_SECRET must be set (32+ chars)");
  return new TextEncoder().encode(s);
}

function adminEmail() {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
}

function passwordHash() {
  const raw = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!raw) return null;
  if (raw.startsWith("$2")) return raw;
  const decoded = Buffer.from(raw, "base64").toString("utf8");
  return decoded.startsWith("$2") ? decoded : null;
}

export function adminConfigured() {
  return Boolean(adminEmail() && passwordHash());
}

export async function checkCredentials(email: string, password: string) {
  const want = adminEmail();
  const hash = passwordHash();
  const ok = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return Boolean(want && hash && ok && email.trim().toLowerCase() === want);
}

export async function createAdminSession() {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminEmail()!)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: MAX_AGE,
  });
}

export async function destroyAdminSession() {
  (await cookies()).set(COOKIE, "", { path: "/admin", maxAge: 0 });
}

/** The signed-in admin's email, or null. A session stops working when ADMIN_EMAIL changes. */
export async function getAdmin(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  const want = adminEmail();
  if (!token || !want) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: AUDIENCE });
    return payload.sub === want ? want : null;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<string> {
  const a = await getAdmin();
  if (!a) redirect("/admin/login/");
  return a;
}
