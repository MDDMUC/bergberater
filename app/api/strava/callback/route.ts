import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readVault, writeVault } from "@/lib/connect-store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const fail = (reason: string) => NextResponse.redirect(`${origin}/?sources=strava&error=${encodeURIComponent(reason)}`);
  if (url.searchParams.get("error")) return fail("Strava did not grant access.");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("se_strava_state")?.value;
  jar.set("se_strava_state", "", { httpOnly: true, path: "/", maxAge: 0 });
  if (!code || !state || !expected || state !== expected) return fail("The Strava login could not be verified. Try again.");
  const body = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID || "",
    client_secret: process.env.STRAVA_CLIENT_SECRET || "",
    code,
    grant_type: "authorization_code",
  });
  const tokenRes = await fetch("https://www.strava.com/oauth/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  if (!tokenRes.ok) return fail("Strava rejected the login.");
  const token = await tokenRes.json();
  const vault = await readVault();
  vault.strava = { access: token.access_token, refresh: token.refresh_token, expiresAt: Number(token.expires_at) * 1000 };
  await writeVault(vault);
  return NextResponse.redirect(`${origin}/?sources=strava`);
}
