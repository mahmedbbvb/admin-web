import { createHmac, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "fitlife_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const DEFAULT_PASSWORD_SALT = "fitlife-admin-pw-v1-salt-9f2c7b4a";
const DEFAULT_PASSWORD_SCRYPT_HEX =
  "9e8c1c5b4f581e67283c932f3d3a25caeb4bad01eb0018fd06d736989eeeaac51592e25d434b432dac2cc5ecaaf1ec55b29327a3775e9414b7f5a4072d2ca9f1";

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    `fitlife-session-key-${DEFAULT_PASSWORD_SCRYPT_HEX.slice(0, 32)}`
  );
}

function signPayload(payload: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("base64url");
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp })).toString(
    "base64url",
  );
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = signPayload(payload);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8"),
    ) as { role?: string; exp?: number };
    if (decoded.role !== "admin") return false;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function verifyAdminPassword(candidate: string): boolean {
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(envPassword);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  const derived = scryptSync(candidate, DEFAULT_PASSWORD_SALT, 64);
  const expected = Buffer.from(DEFAULT_PASSWORD_SCRYPT_HEX, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdminApi(): Promise<NextResponse | null> {
  const ok = await isAdminAuthenticated();
  if (!ok) {
    return NextResponse.json(
      { error: "Unauthorized — Admin login required" },
      { status: 401 },
    );
  }
  return null;
}

export function verifyAppApiKey(request: Request): NextResponse | null {
  const requiredKey = process.env.APP_API_KEY?.trim();
  if (!requiredKey) return null; // Open when not configured yet
  const provided = request.headers.get("x-app-key")?.trim() || "";
  const a = Buffer.from(provided);
  const b = Buffer.from(requiredKey);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Invalid app API key" }, { status: 401 });
  }
  return null;
}

export function sessionCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
