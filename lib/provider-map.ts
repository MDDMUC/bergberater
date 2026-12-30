import type { Activity, SportId } from "./types";

const STRAVA_SPORT: Record<string, SportId> = {
  MountainBikeRide: "mtb",
  EMountainBikeRide: "emtb",
  Ride: "road",
  GravelRide: "road",
  VirtualRide: "road",
  EBikeRide: "ebike",
  BackcountrySki: "tour",
  Ski: "tour",
  AlpineSki: "ski",
  NordicSki: "tour",
};

const GARMIN_SPORT: Record<string, SportId> = {
  mountain_biking: "mtb",
  downhill_biking: "mtb",
  e_mountain_biking: "emtb",
  road_biking: "road",
  gravel_cycling: "road",
  cycling: "road",
  virtual_ride: "road",
  e_biking: "ebike",
  e_bike_mountain: "emtb",
  backcountry_skiing: "tour",
  ski_touring: "tour",
  resort_skiing: "ski",
  alpine_skiing: "ski",
  skiing: "ski",
};

function localDate(value: string) {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : value.slice(0, 10);
}

export function fromStrava(raw: Record<string, unknown>): Activity | null {
  const sport = STRAVA_SPORT[String(raw.type || "")];
  if (!sport || raw.id == null) return null;
  const distance = Number(raw.distance || 0);
  const moving = Number(raw.moving_time || raw.elapsed_time || 0);
  return {
    id: `strava-${raw.id}`,
    date: localDate(String(raw.start_date_local || raw.start_date || "")),
    sport,
    title: String(raw.name || "Strava activity"),
    up: Math.round(Number(raw.total_elevation_gain || 0)),
    down: Math.round(Number(raw.elev_loss || 0)),
    distanceM: Math.round(distance),
    minutes: Math.max(1, Math.round(moving / 60)),
    source: "strava",
    route: `strava-${raw.id}`,
  };
}

export function fromGarmin(raw: Record<string, unknown>): Activity | null {
  const typeObj = raw.activityType as { typeKey?: string } | undefined;
  const key = String(typeObj?.typeKey || raw.activityType || "").toLowerCase();
  const sport = GARMIN_SPORT[key];
  const id = raw.activityId ?? raw.activity_id;
  if (!sport || id == null) return null;
  const start = String(raw.startTimeLocal || raw.startTimeGMT || "");
  const seconds = Number(raw.movingDuration || raw.duration || raw.elapsedDuration || 0);
  return {
    id: `garmin-${id}`,
    date: localDate(start),
    sport,
    title: String(raw.activityName || "Garmin activity"),
    up: Math.round(Number(raw.elevationGain || raw.ascent || 0)),
    down: Math.round(Number(raw.elevationLoss || raw.descent || 0)),
    distanceM: Math.round(Number(raw.distance || 0)),
    minutes: Math.max(1, Math.round(seconds / 60)),
    source: "garmin",
    route: `garmin-${id}`,
  };
}
