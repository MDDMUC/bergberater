import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { cookies } from "next/headers";

export type StravaTokens = { access: string; refresh: string; expiresAt: number };
export type ConnectionVault = { strava?: StravaTokens; garminKey?: string };

const COOKIE = "se_sources";

function key() {
  const secret = process.env.STRAWBERRY_SESSION_SECRET || "dev-only-strawberry-session-secret";
  return scryptSync(secret, "strawberry-express", 32);
}

export function seal(data: ConnectionVault) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, body]).toString("base64url");
}

export function open(raw: string | undefined): ConnectionVault {
  if (!raw) return {};
  try {
    const buf = Buffer.from(raw, "base64url");
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const body = buf.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8"));
  } catch {
    return {};
  }
}

export async function readVault() {
  const jar = await cookies();
  return open(jar.get(COOKIE)?.value);
}

export async function writeVault(data: ConnectionVault) {
  const jar = await cookies();
  const empty = !data.strava && !data.garminKey;
  jar.set(COOKIE, empty ? "" : seal(data), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: empty ? 0 : 60 * 60 * 24 * 180,
  });
}
