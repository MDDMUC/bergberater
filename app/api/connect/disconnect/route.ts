import { NextResponse } from "next/server";
import { readVault, writeVault } from "@/lib/connect-store";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => ({}));
  const vault = await readVault();
  if (payload.provider === "strava") delete vault.strava;
  if (payload.provider === "garmin") delete vault.garminKey;
  await writeVault(payload.provider === "all" ? {} : vault);
  return NextResponse.json({ ok: true });
}
