import { NextResponse } from "next/server";
import { readVault } from "@/lib/connect-store";

export async function GET() {
  const vault = await readVault();
  return NextResponse.json({
    strava: Boolean(vault.strava?.refresh),
    garmin: Boolean(vault.garminKey),
    stravaConfigured: Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET),
  });
}
