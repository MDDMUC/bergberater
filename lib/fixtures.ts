import type { Activity, Award, SportDef, SportId } from "./types.ts";

export const SPORTS: SportDef[] = [
  { id: "mtb", label: "Mountain bike", group: "Bike", icon: "bike", target: [42800, 42500, 2840, 165, 64] },
  { id: "emtb", label: "E-mountain bike", group: "Bike", icon: "ebike", target: [12600, 12400, 620, 38, 18] },
  { id: "road", label: "Road bike", group: "Bike", icon: "bike", target: [8400, 8300, 1240, 48, 22] },
  { id: "ebike", label: "E-bike", group: "Bike", icon: "ebike", target: [3200, 3150, 480, 24, 12] },
  { id: "tour", label: "Ski touring", group: "Ski", icon: "skiTour", target: [32400, 32100, 420, 108, 28] },
  { id: "ski", label: "Alpine skiing", group: "Ski", icon: "ski", target: [120, 48600, 280, 42, 14] },
];

export const DEMO_DATE = "2026-12-28";
const DAYS = 86400000;
const dateISO = (t: number) => new Date(t).toISOString().slice(0, 10);
const startYear = (y: number) => Date.UTC(y, 0, 1);

const named: Record<SportId, { date: string; title: string; up: number; down: number; km: number; h: number; route: string }[]> = {
  mtb: [
    { date: "2026-12-26", title: "Winter loop at Tegernsee", up: 680, down: 675, km: 32.8, h: 2.3, route: "tegernsee" },
    { date: "2026-12-20", title: "Mountain-bike loop at Schliersee", up: 920, down: 915, km: 42.6, h: 3.25, route: "schliersee" },
    { date: "2026-08-22", title: "Alpine panorama", up: 1450, down: 1440, km: 92, h: 6.5, route: "alpen" },
  ],
  emtb: [{ date: "2026-12-12", title: "Winter forest loop", up: 650, down: 645, km: 34, h: 2, route: "wald" }],
  road: [{ date: "2026-11-15", title: "Road loop through the Alpine foothills", up: 380, down: 380, km: 65, h: 2.9, route: "vorland" }],
  ebike: [{ date: "2026-11-04", title: "Evening ride at Ammersee", up: 220, down: 215, km: 38, h: 1.9, route: "ammersee" }],
  tour: [
    { date: "2026-12-28", title: "Ski tour at Spitzingsee", up: 1200, down: 1180, km: 12.4, h: 3.7, route: "spitzing" },
    { date: "2026-12-13", title: "Up to Taubenstein", up: 960, down: 950, km: 11, h: 3, route: "taubenstein" },
  ],
  ski: [{ date: "2026-12-23", title: "Ski day at Sudelfeld", up: 120, down: 4200, km: 38.2, h: 4.583333, route: "sudelfeld" }],
};

function alloc(total: number, n: number, seed: number) {
  const w = Array.from({ length: n }, (_, i) => 85 + ((i * 37 + seed * 19) % 31));
  const sw = w.reduce((a, b) => a + b, 0);
  const vals = w.map((x) => Math.floor((total * x) / sw));
  let rem = total - vals.reduce((a, b) => a + b, 0);
  for (let i = 0; i < rem; i++) vals[i % n]++;
  return vals;
}

export function makeFixtures(): Activity[] {
  const result: Activity[] = [];
  for (const year of [2024, 2025, 2026]) {
    SPORTS.forEach((s, si) => {
      const scale = year === 2026 ? 1 : year === 2025 ? 0.85 : 0.72;
      const [up, down, km, h, dayCount] = s.target;
      const specials = year === 2026 ? named[s.id] || [] : [];
      const converted: Activity[] = specials.map((a, i) => ({
        id: `${year}-${s.id}-named-${i}`,
        sport: s.id,
        date: a.date,
        title: a.title,
        up: a.up,
        down: a.down,
        minutes: Math.round(a.h * 60),
        distanceM: Math.round(a.km * 1000),
        source: "mock",
        route: a.route,
      }));
      result.push(...converted);
      const n = Math.max(1, Math.round(dayCount * scale) - converted.length);
      const all = [Math.round(up * scale), Math.round(down * scale), Math.round(km * 1000 * scale), Math.round(h * 60 * scale)];
      const fields = ["up", "down", "distanceM", "minutes"] as const;
      const remaining = all.map((x, j) => Math.max(0, x - converted.reduce((a, r) => a + r[fields[j]], 0)));
      const distributions = remaining.map((v, j) => alloc(v, n, si + j));
      let possible = Array.from({ length: year === 2026 ? 347 : 365 }, (_, i) => dateISO(startYear(year) + i * DAYS)).filter(
        (d) => !specials.some((sp) => sp.date === d),
      );
      possible = possible.filter((d) => {
        const m = Number(d.slice(5, 7));
        return s.group === "Ski" ? [1, 2, 3, 4, 11, 12].includes(m) : m >= 3 && m <= 11;
      });
      const chosen = Array.from({ length: n }, (_, i) => possible[Math.floor((i + 0.25 + si * 0.04) * possible.length / n)]);
      chosen.forEach((date, i) =>
        result.push({
          id: `${year}-${s.id}-${i}`,
          date,
          sport: s.id,
          title:
            s.group === "Ski"
              ? s.id === "tour"
                ? "Ski tour in the foothills"
                : "Ski day in the Alps"
              : s.id === "road"
                ? "Road loop"
                : "Ride in the Alpine foothills",
          up: distributions[0][i],
          down: distributions[1][i],
          distanceM: distributions[2][i],
          minutes: distributions[3][i],
          source: "mock",
          route: `demo-${s.id}-${i}`,
        }),
      );
    });
  }
  const old = result
    .filter((a) => a.sport === "mtb" && a.date < "2026-12-01")
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);
  old.forEach((a) => {
    a.route = "tegernsee";
  });
  return result.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export const FIXTURES = makeFixtures();

export const SYNC_ACTIVITY: Activity = {
  id: "mock-sync-2026-12-29",
  date: "2026-12-29",
  sport: "tour",
  title: "New ski tour at Rosskopf",
  up: 1200,
  down: 1190,
  distanceM: 12000,
  minutes: 240,
  source: "mock",
  route: "rosskopf",
};

export const AWARDS: Award[] = [
  { id: "a1", type: "QOM", title: "Summit climb", sport: "tour", date: "2026-12-28", activityId: "2026-tour-named-0" },
  { id: "a2", type: "PB", title: "1,200 m of ascent on one ski tour", sport: "tour", date: "2026-12-28", activityId: "2026-tour-named-0" },
  { id: "a3", type: "Ziel", title: "75% of the annual goal", sport: null, date: "2026-11-18" },
  { id: "a4", type: "PB", title: "Longest mountain-bike ride", sport: "mtb", date: "2026-08-22", activityId: "2026-mtb-named-2" },
  { id: "a5", type: "QOM", title: "Alpine panorama", sport: "mtb", date: "2026-07-23" },
  { id: "a6", type: "Serie", title: "14 active weeks", sport: null, date: "2026-12-28" },
  { id: "a7", type: "PB", title: "Longest road ride", sport: "road", date: "2025-08-18" },
  { id: "a8", type: "QOM", title: "Forest climb", sport: "mtb", date: "2025-07-20" },
];

export const SYNC_AWARDS: Award[] = [
  { id: "sync-qom", type: "QOM", title: "Rosskopf summit climb", sport: "tour", date: SYNC_ACTIVITY.date, activityId: SYNC_ACTIVITY.id },
  { id: "sync-pb", type: "PB", title: "New best · Rosskopf", sport: "tour", date: SYNC_ACTIVITY.date, activityId: SYNC_ACTIVITY.id },
  { id: "sync-milestone", type: "Ziel", title: "100,000 metres of ascent this year", sport: null, date: SYNC_ACTIVITY.date, activityId: SYNC_ACTIVITY.id },
];
