import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const id = process.env.STRAVA_CLIENT_ID;
  if (!id || !process.env.STRAVA_CLIENT_SECRET) {
    return NextResponse.json({ error: "Strava app credentials are not configured." }, { status: 503 });
  }
  const origin = new URL(request.url).origin;
  const redirect = process.env.STRAVA_REDIRECT_URI || `${origin}/api/strava/callback`;
  const state = randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set("se_strava_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
  const url = new URL("https://www.strava.com/oauth/authorize");
  url.searchParams.set("client_id", id);
  url.searchParams.set("redirect_uri", redirect);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("approval_prompt", "auto");
  url.searchParams.set("scope", "activity:read_all");
  url.searchParams.set("state", state);
  return NextResponse.redirect(url);
}
