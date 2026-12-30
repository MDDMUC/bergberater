import { SPORTS } from "./fixtures.ts";
import type { Activity, GoalVector, MetricIndex, SportId } from "./types";

export const METRICS: { key: "up" | "distanceM" | "minutes" | "down" | "days"; label: string; unit: string }[] = [
  { key: "up", label: "Ascent", unit: "hm" },
  { key: "distanceM", label: "Distance", unit: "km" },
  { key: "minutes", label: "Active time", unit: "h" },
  { key: "down", label: "Descent", unit: "m" },
  { key: "days", label: "Sport days", unit: "days" },
];

const DAYS = 86400000;

export const fmt = (n: number, d = 0) =>
  Number(n || 0).toLocaleString("en-GB", { maximumFractionDigits: d, minimumFractionDigits: d });

export const sportOf = (id: string) => SPORTS.find((s) => s.id === id)!;

export function dateISO(t: number) {
  return new Date(t).toISOString().slice(0, 10);
}

export function isoWeek(date: string) {
  const t = new Date(date + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return dateISO(t.getTime());
}

export function shiftDay(d: string, n: number) {
  return dateISO(Date.parse(d) + n * DAYS);
}

export function selectedSports(group: string, sub: string[] = []) {
  return SPORTS.filter((s) => (group === "All" || s.group === group) && (!sub.length || sub.includes(s.id))).map((s) => s.id);
}

export function filterActs(arr: Activity[], ids: string[], from = "0000", to = "9999") {
  return arr.filter((a) => ids.includes(a.sport) && a.date >= from && a.date <= to);
}

export type Totals = [number, number, number, number, number];

export function totals(arr: Activity[]): Totals {
  return [
    arr.reduce((s, a) => s + a.up, 0),
    arr.reduce((s, a) => s + a.distanceM, 0) / 1000,
    arr.reduce((s, a) => s + a.minutes, 0) / 60,
    arr.reduce((s, a) => s + a.down, 0),
    new Set(arr.map((a) => a.date)).size,
  ];
}

export function weeks(arr: Activity[], anchor: string) {
  const active = new Set(arr.filter((a) => a.date <= anchor).map((a) => isoWeek(a.date)));
  let cur = isoWeek(anchor);
  if (!active.has(cur)) cur = shiftDay(cur, -7);
  let current = 0;
  while (active.has(cur)) {
    current++;
    cur = shiftDay(cur, -7);
  }
  let best = 0;
  let run = 0;
  let last: string | null = null;
  for (const w of [...active].sort()) {
    run = last && shiftDay(last, 7) === w ? run + 1 : 1;
    best = Math.max(best, run);
    last = w;
  }
  return {
    current,
    best,
    strip: Array.from({ length: 16 }, (_, i) => active.has(shiftDay(isoWeek(anchor), (i - 15) * 7))),
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function bins(arr: Activity[], from: string, to: string, metric: number, mode: "week" | "month" | "year" = "month") {
  const labels: string[] = [];
  const vals: number[] = [];
  if (mode === "week") {
    for (let i = 0; i < 4; i++) {
      const f = shiftDay(from, i * 7);
      const t = shiftDay(f, 6);
      labels.push(`Wk ${i + 1}`);
      vals.push(totals(arr.filter((a) => a.date >= f && a.date <= t))[metric]);
    }
  } else if (mode === "year") {
    for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
      labels.push(String(y));
      vals.push(totals(arr.filter((a) => a.date.startsWith(String(y))))[metric]);
    }
  } else {
    for (let m = 1; m <= 12; m++) {
      const k = from.slice(0, 4) + "-" + String(m).padStart(2, "0");
      labels.push(MONTHS[m - 1]);
      vals.push(totals(arr.filter((a) => a.date.startsWith(k)))[metric]);
    }
  }
  return { labels, vals };
}

export function targetDefaults(ids: SportId[]): GoalVector {
  const groups = new Set(ids.map((id) => sportOf(id).group));
  if (groups.size === 2) return [120000, 6000, 500, 150000, 150];
  if (ids.length === 4) return [80000, 6000, 350, 80000, 100];
  if (ids.length === 2 && groups.has("Ski")) return [40000, 900, 175, 90000, 45];
  const t = SPORTS.filter((s) => ids.includes(s.id)).reduce(
    (acc, s) => acc.map((v, i) => v + s.target[i]) as GoalVector,
    [0, 0, 0, 0, 0],
  );
  return [
    Math.max(1000, Math.ceil((t[0] * 1.18) / 1000) * 1000),
    Math.max(100, Math.ceil((t[2] * 1.18) / 100) * 100),
    Math.max(10, Math.ceil((t[3] * 1.18) / 10) * 10),
    Math.max(1000, Math.ceil((t[1] * 1.18) / 1000) * 1000),
    Math.ceil(t[4] * 1.18),
  ];
}

export function hours(m: number) {
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") + " h";
}

export function metricValue(v: number, i: number) {
  return fmt(v, i === 1 || i === 2 ? 1 : 0) + " " + METRICS[i].unit;
}

export function formatLongDate(d: string) {
  return new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function formatMonth(ym: string) {
  return new Date(ym + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

export type { MetricIndex };
