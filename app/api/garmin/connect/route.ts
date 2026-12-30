import { NextResponse } from "next/server";
import { readVault, writeVault } from "@/lib/connect-store";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => ({}));
  const apiKey = String(payload.apiKey || "").trim();
  if (apiKey.length < 20) return NextResponse.json({ error: "Paste the Personal API key from Garmin Connect." }, { status: 400 });
  const tokenRes = await fetch("https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token", {
    method: "POST",
    headers: { Authorization: `ApiKey ${apiKey}` },
  });
  const raw = await tokenRes.text();
  if (!tokenRes.ok || !raw.trim()) return NextResponse.json({ error: "Garmin did not accept that key." }, { status: 401 });
  const vault = await readVault();
  vault.garminKey = apiKey;
  await writeVault(vault);
  return NextResponse.json({ ok: true });
}
