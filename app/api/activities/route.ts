import { NextResponse } from "next/server";
import { readVault, writeVault } from "@/lib/connect-store";
import { fromGarmin, fromStrava } from "@/lib/provider-map";
import type { Activity } from "@/lib/types";

async function stravaAccess() {
  const vault = await readVault();
  const saved = vault.strava;
  if (!saved) return null;
  if (saved.expiresAt > Date.now() + 60_000) return saved.access;
  const body = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID || "",
    client_secret: process.env.STRAVA_CLIENT_SECRET || "",
    grant_type: "refresh_token",
    refresh_token: saved.refresh,
  });
  const res = await fetch("https://www.strava.com/oauth/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  if (!res.ok) throw new Error("Strava session expired. Connect again.");
  const token = await res.json();
  vault.strava = { access: token.access_token, refresh: token.refresh_token, expiresAt: Number(token.expires_at) * 1000 };
  await writeVault(vault);
  return token.access_token as string;
}

async function garminAccess(apiKey: string) {
  const res = await fetch("https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token", {
    method: "POST",
    headers: { Authorization: `ApiKey ${apiKey}` },
  });
  const raw = await res.text();
  if (!res.ok || !raw.trim()) throw new Error("Garmin key was rejected. Create a new one in Garmin Connect.");
  try {
    const token = JSON.parse(raw);
    return String(token.access_token || token.token || raw);
  } catch {
    return raw.trim();
  }
}

export async function GET() {
  const vault = await readVault();
  const activities: Activity[] = [];
  const errors: string[] = [];
  let skipped = 0;

  if (vault.strava) {
    try {
      const access = await stravaAccess();
      for (let page = 1; page <= 5; page++) {
        const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?page=${page}&per_page=100`, {
          headers: { Authorization: `Bearer ${access}` },
        });
        if (!res.ok) throw new Error("Strava activities could not be read.");
        const rows = (await res.json()) as Record<string, unknown>[];
        if (!rows.length) break;
        for (const row of rows) {
          const mapped = fromStrava(row);
          if (mapped) activities.push(mapped);
          else skipped++;
        }
        if (rows.length < 100) break;
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Strava sync failed.");
    }
  }

  if (vault.garminKey) {
    try {
      const access = await garminAccess(vault.garminKey);
      const auth = typeof access === "string" ? access : "";
      for (let start = 0; start < 500; start += 100) {
        const res = await fetch(`https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities?start=${start}&limit=100`, {
          headers: { Authorization: `Bearer ${auth}` },
        });
        if (!res.ok) throw new Error("Garmin activities could not be read.");
        const payload = await res.json();
        const rows = (Array.isArray(payload) ? payload : payload.activities || payload.items || []) as Record<string, unknown>[];
        if (!rows.length) break;
        for (const row of rows) {
          const mapped = fromGarmin(row);
          if (mapped) activities.push(mapped);
          else skipped++;
        }
        if (rows.length < 100) break;
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Garmin sync failed.");
    }
  }

  activities.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  return NextResponse.json({ activities, skipped, errors });
}
