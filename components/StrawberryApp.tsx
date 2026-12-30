"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  bins,
  filterActs,
  fmt,
  formatLongDate,
  formatMonth,
  hours,
  metricValue,
  METRICS,
  selectedSports,
  shiftDay,
  sportOf,
  targetDefaults,
  totals,
  weeks,
  dateISO,
} from "@/lib/domain";
import { AWARDS, DEMO_DATE, FIXTURES, SPORTS, SYNC_ACTIVITY, SYNC_AWARDS } from "@/lib/fixtures";
import type { Activity, Award, GoalVector, ModuleId, ModulePref } from "@/lib/types";
import { Badge, Icon } from "./icons";
import { ConnectSources } from "./ConnectSources";

const MODULES: Record<ModuleId, string> = {
  elevation: "Ascent goal",
  forecast: "Tour forecast",
  goals: "Other annual goals",
  days: "Sport days",
  streak: "Weekly streak",
  calendar: "Activity calendar",
  harvest: "Harvest",
};
const DEFAULT_MODULES: ModulePref[] = (Object.keys(MODULES) as ModuleId[]).map((id) => ({ id, on: true }));
const SEGMENTS = [
  { name: "Summit climb", dist: 2.4, grade: 8.2, up: 197, times: [962, 938, 915, 890, 872] },
  { name: "Panorama loop", dist: 1.8, grade: 6.4, up: 115, times: [580, 562, 550, 526, 532] },
  { name: "Lakeside path", dist: 3.2, grade: 1.2, up: 38, times: [490, 470, 438, 425, 430] },
];
const LEADERS: [string, string, number, number, number, boolean, number][] = [
  ["Lukas M.", "Men", 36, 78, -130, true, 12],
  ["Thomas B.", "Men", 43, 82, -82, false, 10],
  ["Julia K.", "Women", 34, 62, -62, true, 12],
  ["Lisa W.", "Women", 42, 58, -26, false, 11],
  ["Antonia", "Women", 41, 64, 0, true, 12],
  ["Sophie R.", "Women", 44, 68, 19, true, 12],
  ["Nina H.", "Women", 29, 55, 38, false, 9],
];
const ROUTE_SHAPES = [
  "M52 115L75 98L98 105L110 78L145 65L160 38L193 22L212 40L186 65L170 94L133 111L98 105",
  "M52 115L89 98L115 55L158 33L204 46L229 82L188 117L120 125Z",
  "M24 122L70 96L111 112L147 56L179 43L195 15L222 48L270 74L245 119L176 131L111 112",
  "M40 105L90 50L120 80L165 35L195 65L260 30L285 100L212 114L150 121L40 105",
];
const AWARD_LABEL: Record<string, string> = {
  QOM: "Queen of the Mountain",
  KOM: "King of the Mountain",
  PB: "Personal best",
  Ziel: "Milestone",
  Serie: "Weekly streak",
  "2nd": "Second-best time",
  "3rd": "Third-best time",
  PR: "Personal record",
};

type Tab = "home" | "stats" | "activities" | "harvest";
type View = null | "settings" | "detail" | "segment" | "matched" | "recap" | "compare";

type Persisted = { goals: Record<string, GoalVector>; modules: ModulePref[]; sync: boolean; seen: boolean };

function loadPersisted(): Persisted {
  if (typeof window === "undefined") return { goals: {}, modules: DEFAULT_MODULES, sync: false, seen: false };
  try {
    const raw = JSON.parse(localStorage.getItem("se-express-en") || "{}");
    return {
      goals: raw.goals || {},
      modules: raw.modules || DEFAULT_MODULES,
      sync: !!raw.sync,
      seen: !!raw.seen,
    };
  } catch {
    return { goals: {}, modules: DEFAULT_MODULES, sync: false, seen: false };
  }
}

function Ring({ pct }: { pct: number }) {
  const c = 307.88;
  return (
    <svg className="ring" width="112" height="112" viewBox="0 0 120 120" role="img" aria-label={`${pct} percent`}>
      <circle cx="60" cy="60" r="49" fill="none" stroke="#ededf0" strokeWidth="9" />
      <circle
        cx="60"
        cy="60"
        r="49"
        fill="none"
        stroke="#D54855"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${(Math.min(100, pct) / 100) * c} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="68" textAnchor="middle" fontSize="26" fontWeight="750" fill="#24252b">
        {pct}%
      </text>
    </svg>
  );
}

function Bar({ value, max, color }: { value: number; max: number; color?: string }) {
  return (
    <div className="bar">
      <span style={{ width: `${Math.min(100, Math.max(0, max ? (value / max) * 100 : 0))}%`, background: color }} />
    </div>
  );
}

function Stat({ label, value, cls = "value" }: { label: ReactNode; value: ReactNode; cls?: string }) {
  return (
    <div>
      <span className="caption">{label}</span>
      <div className={cls}>{value}</div>
    </div>
  );
}

function Chart({
  labels,
  vals,
  compare,
  focus,
  unit,
  onPick,
}: {
  labels: string[];
  vals: number[];
  compare?: number[] | null;
  focus: number;
  unit: string;
  onPick: (i: number) => void;
}) {
  const max = Math.max(1, ...vals, ...(compare || []));
  return (
    <div className="chart-area">
      <div className="chart-axis">
        <span>{fmt(max, 1)}</span>
        <span>{unit}</span>
      </div>
      <div className="chart-bars">
        {vals.map((v, i) => (
          <button key={labels[i] + i} className={`${focus === i ? "active" : ""} ${compare ? "pair" : ""}`} onClick={() => onPick(i)} aria-label={`${labels[i]}: ${fmt(v, 1)}`}>
            {compare ? <i className="bar-b" style={{ height: `${(compare[i] / max) * 100}%` }} /> : null}
            <i className="bar-a" style={{ height: `${(v / max) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className="chart-labels">
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  );
}

function RouteMap({ activity }: { activity: Activity }) {
  const i = [...activity.route].reduce((s, c) => s + c.charCodeAt(0), 0) % ROUTE_SHAPES.length;
  return (
    <svg className="route-map" viewBox="0 0 320 144" role="img" aria-label="Schematic sample route">
      <rect width="320" height="144" fill="#E4E9DF" />
      <path d="M0 0H120L142 44 95 92 0 73zm320 0v144h-85l-40-95 46-49z" fill="#d0dfc7" />
      {Array.from({ length: 7 }, (_, n) => (
        <path key={n} d={`M0 ${n * 24}Q90 ${n * 24 - 40} 180 ${n * 24 + 5}T320 ${n * 24 - 15}`} stroke="#c0cdb8" fill="none" />
      ))}
      <path d="M0 106Q70 65 130 100T320 60" stroke="white" strokeWidth="7" fill="none" />
      <path d="M260 144Q220 100 265 70T280 0" stroke="#b3d5df" strokeWidth="18" fill="none" />
      <path d={ROUTE_SHAPES[i]} stroke="#D54855" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <text x="10" y="15" fontSize="9" fill="#53664e">
        Sample route · not GPS
      </text>
    </svg>
  );
}

function Profile({ distanceKm }: { distanceKm: number }) {
  return (
    <>
      <svg className="profile" viewBox="0 0 320 100" role="img" aria-label="Schematic elevation profile">
        <path d="M0 80L0 70L35 60L65 52L90 55L125 30L160 5L195 30L225 50L270 65L320 75L320 80Z" fill="#D5485525" />
        <path d="M0 70L35 60L65 52L90 55L125 30L160 5L195 30L225 50L270 65L320 75" stroke="#D54855" strokeWidth="2" fill="none" />
        <g fill="#686b74" fontSize="10">
          <text x="0" y="96">0 km</text>
          <text x="320" y="96" textAnchor="end">{fmt(distanceKm, 1)} km</text>
        </g>
      </svg>
      <span className="caption">Schematic profile · no GPS samples</span>
    </>
  );
}

export function StrawberryApp() {
  const saved = useMemo(loadPersisted, []);
  const [tab, setTab] = useState<Tab>("home");
  const [view, setView] = useState<View>(null);
  const [group, setGroup] = useState("All");
  const [sub, setSub] = useState<string[]>([]);
  const [year, setYear] = useState("2026");
  const [period, setPeriod] = useState("year");
  const [metric, setMetric] = useState(0);
  const [barIndex, setBarIndex] = useState(11);
  const [compareIndex, setCompareIndex] = useState(11);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<string | null>(null);
  const [segment, setSegment] = useState(0);
  const [gender, setGender] = useState("All");
  const [age, setAge] = useState("All");
  const [weight, setWeight] = useState("All");
  const [rankPeriod, setRankPeriod] = useState("All");
  const [following, setFollowing] = useState(false);
  const [goals, setGoals] = useState<Record<string, GoalVector>>(saved.goals);
  const [modules, setModules] = useState<ModulePref[]>(saved.modules);
  const [sync, setSync] = useState(saved.sync);
  const [seen, setSeen] = useState(saved.seen);
  const [calendar, setCalendar] = useState("2026-12");
  const [day, setDay] = useState("2026-12-28");
  const [tour, setTour] = useState("tour");
  const [recapMonth, setRecapMonth] = useState("2026-12");
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [compareA, setCompareA] = useState("2026-01-01");
  const [compareB, setCompareB] = useState("2026-12-28");
  const [compareC, setCompareC] = useState("2025-01-01");
  const [compareD, setCompareD] = useState("2025-12-28");
  const [effort, setEffort] = useState(0);
  const [limit, setLimit] = useState(12);
  const [offline, setOffline] = useState(false);
  const [live, setLive] = useState<Activity[] | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    localStorage.setItem("se-express-en", JSON.stringify({ goals, modules, sync, seen }));
  }, [goals, modules, sync, seen]);

  useEffect(() => {
    if (!playing || view !== "recap") return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % 4), 3500);
    return () => window.clearInterval(id);
  }, [playing, view]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("sources")) setView("settings");
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const on = () => setOffline(!navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);

  const acts = live?.length ? live : sync ? [SYNC_ACTIVITY, ...FIXTURES] : FIXTURES;
  const usingLive = Boolean(live?.length);
  const awards = sync ? [...SYNC_AWARDS, ...AWARDS] : AWARDS;
  const ids = selectedSports(group, sub);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
  const anchor = usingLive ? today : sync ? SYNC_ACTIVITY.date : DEMO_DATE;
  const scopeKey = year + ":" + [...ids].sort().join(",");
  const goal = goals[scopeKey] || targetDefaults(ids as never);
  const bounds: [string, string] = year === "All time" ? ["2024-01-01", anchor] : [year + "-01-01", year === "2026" ? anchor : year + "-12-31"];
  const yearRows = filterActs(acts, ids, ...bounds);
  const harvestItems = awards.filter((a) => a.date >= bounds[0] && a.date <= bounds[1] && (!a.sport || ids.includes(a.sport)));

  function goTop() {
    requestAnimationFrame(() => {
      if (mainRef.current) mainRef.current.scrollTop = 0;
    });
  }
  function openTab(next: Tab) {
    setTab(next);
    setView(null);
    setLimit(12);
    setPlaying(false);
    goTop();
  }
  function openView(next: View) {
    setView(next);
    setPlaying(false);
    goTop();
  }
  function pickGroup(v: string) {
    setGroup(v);
    setSub([]);
    setLimit(12);
  }
  function toggleSub(v: string) {
    const allowed = SPORTS.filter((s) => group === "All" || s.group === group).map((s) => s.id);
    setSub((cur) => {
      const next = !cur.length ? [v] : cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
      return next.length === allowed.length ? [] : next;
    });
  }
  function pickYear(v: string) {
    setYear(v);
    setBarIndex(11);
    if (v !== "All time") {
      setCalendar(v + "-12");
      setDay(v + "-12-28");
    }
  }
  function shiftMonth(key: "calendar" | "recap", delta: number) {
    const current = key === "calendar" ? calendar : recapMonth;
    const [y, m] = current.split("-").map(Number);
    const next = dateISO(Date.UTC(y, m - 1 + delta, 1)).slice(0, 7);
    if (key === "calendar") {
      setCalendar(next);
      setDay(next + "-01");
    } else {
      setRecapMonth(next);
      setSlide(0);
    }
  }

  function sportFilters(compact = false) {
    const groups: [string, ReactNode][] = compact
      ? [["All", "All"], ["Bike", "Bike"], ["Ski", "Ski"]]
      : [["All", "All"], ["Bike", <><Icon name="bike" size={18} /> Bike</>], ["Ski", <><Icon name="skiTour" size={18} /> Ski</>]];
    const list = group === "All" ? SPORTS : SPORTS.filter((s) => s.group === group);
    const selected = sub.length ? sub : ids;
    return (
      <>
        <div className="seg" role="group" aria-label="Sport group">
          {groups.map(([v, label]) => (
            <button key={v} className={group === v ? "active" : ""} aria-pressed={group === v} onClick={() => pickGroup(v)}>
              {label}
            </button>
          ))}
        </div>
        <div className="chips">
          {list.map((s) => (
            <button key={s.id} className={`chip ${selected.includes(s.id) ? "active" : ""}`} aria-pressed={selected.includes(s.id)} onClick={() => toggleSub(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </>
    );
  }

  function yearTabs() {
    return (
      <div className="tabs" role="tablist" aria-label="Year">
        {["2024", "2025", "2026", "All time"].map((v) => (
          <button key={v} className={year === v ? "active" : ""} aria-pressed={year === v} onClick={() => pickYear(v)}>
            {v}
          </button>
        ))}
      </div>
    );
  }

  function awardRow(a: Award) {
    return (
      <div className="award-row" key={a.id}>
        <Badge type={a.type} size={48} />
        <div className="grow">
          <span className="caption">{AWARD_LABEL[a.type] || a.type}</span>
          <strong>{a.title}</strong>
          <span className="caption">
            {formatLongDate(a.date)} · {a.sport ? sportOf(a.sport).label : "All sports"}
          </span>
        </div>
        {a.activityId ? (
          <button className="iconbtn" aria-label="Open activity" onClick={() => { setDetail(a.activityId!); setTab("activities"); setView("detail"); goTop(); }}>
            <Icon name="chevron" size={16} />
          </button>
        ) : null}
      </div>
    );
  }

  function harvestSummary(items: Award[], interactive = false) {
    const groups: [string, string][] = [["QOM", "QOMs"], ["PB", "Personal bests"], ["Ziel", "Milestones"]];
    return (
      <div className="grid3 harvest-summary">
        {groups.map(([type, label]) => (
          <button
            key={type}
            className={interactive && filter === type ? "active" : ""}
            onClick={() => (interactive ? setFilter(filter === type ? "All" : type) : openTab("harvest"))}
          >
            <Badge type={type} size={58} />
            <span className="value">{items.filter((a) => a.type === type).length}</span>
            <span className="caption">{label}</span>
          </button>
        ))}
      </div>
    );
  }

  function calendarBlock() {
    const [y, m] = calendar.split("-").map(Number);
    const start = new Date(Date.UTC(y, m - 1, 1));
    const off = (start.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const data = acts.filter((a) => a.date.startsWith(calendar) && ids.includes(a.sport));
    const chosen = data.filter((a) => a.date === day);
    const cells = [];
    for (let d = 1; d <= count; d++) {
      const date = calendar + "-" + String(d).padStart(2, "0");
      const groups = [...new Set(data.filter((a) => a.date === date).map((a) => sportOf(a.sport).group))];
      cells.push(
        <button key={date} className={`date ${date === day ? "selected" : ""}`} aria-label={date} onClick={() => setDay(date)}>
          {d}
          <span className="dots">{groups.map((g) => <i key={g} className={`dot ${g === "Ski" ? "ski" : ""}`} />)}</span>
        </button>,
      );
    }
    return (
      <>
        <div className="row between">
          <button className="iconbtn" aria-label="Previous month" onClick={() => shiftMonth("calendar", -1)}><Icon name="left" /></button>
          <strong>{formatMonth(calendar)}</strong>
          <button className="iconbtn" aria-label="Next month" onClick={() => shiftMonth("calendar", 1)}><Icon name="chevron" /></button>
        </div>
        <div className="calendar">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <div key={d} className="dow">{d}</div>)}
          {Array.from({ length: off }, (_, i) => <div key={"p" + i} />)}
          {cells}
        </div>
        <div className="row caption"><i className="dot" /> Bike <i className="dot ski" /> Ski</div>
        <div className="space" />
        <strong>{formatLongDate(day)}</strong>
        {chosen.length ? chosen.map((a) => (
          <button key={a.id} className="activity-mini" style={{ width: "100%", textAlign: "left" }} onClick={() => { setDetail(a.id); setTab("activities"); setView("detail"); goTop(); }}>
            <Icon name={sportOf(a.sport).icon} />
            <span className="grow"><strong>{a.title}</strong><span className="caption">{fmt(a.up)} hm · {fmt(a.distanceM / 1000, 1)} km</span></span>
            <Icon name="chevron" size={16} />
          </button>
        )) : <p className="caption">No activity on this day.</p>}
      </>
    );
  }

  function home() {
    const v = totals(yearRows);
    const pct = Math.round((v[0] / goal[0]) * 100);
    const isAll = year === "All time";
    const remaining = Math.max(0, goal[0] - v[0]);
    const forecastModes = SPORTS.filter((s) => ids.includes(s.id) && s.id !== "ski" && yearRows.some((a) => a.sport === s.id && a.up > 0));
    const tourSport = forecastModes.find((s) => s.id === tour) || forecastModes[0];
    const tourRows = tourSport ? yearRows.filter((a) => a.sport === tourSport.id) : [];
    const typical = tourRows.length ? tourRows.reduce((a, r) => a + r.up, 0) / tourRows.length : 0;
    const ws = weeks(filterActs(acts, ids, "2024-01-01", anchor), anchor);
    const dayBike = totals(yearRows.filter((a) => sportOf(a.sport).group === "Bike"))[4];
    const daySki = totals(yearRows.filter((a) => sportOf(a.sport).group === "Ski"))[4];
    const parts: Record<ModuleId, ReactNode> = {
      elevation: (
        <>
          <h2>{isAll ? "Your ascent" : "Your ascent goal"}</h2>
          <div className="hero-metric">
            <div>
              <div className="big">{fmt(v[0])}{isAll ? <span className="unit"> hm</span> : null}</div>
              {isAll ? null : (
                <>
                  <p className="caption">of {fmt(goal[0])} hm</p>
                  <p className="accent strong" style={{ marginTop: 5 }}>{remaining ? `${fmt(remaining)} hm left` : "Annual goal reached"}</p>
                </>
              )}
            </div>
            {isAll ? null : <Ring pct={pct} />}
          </div>
        </>
      ),
      forecast: isAll ? null : tourSport && typical ? (
        <div className="forecast">
          <Icon name={tourSport.icon} size={32} />
          <div className="grow">
            <p>About {Math.ceil(remaining / typical)} more {tourSport.group === "Ski" ? "ski tours" : "rides"}</p>
            <span className="caption">At an average of {fmt(typical)} hm per outing. Based on {tourSport.label}.</span>
            {forecastModes.length > 1 ? (
              <label className="field">Sport for the forecast
                <select value={tourSport.id} onChange={(e) => setTour(e.target.value)} aria-label="Sport for the forecast">
                  {forecastModes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
            ) : null}
          </div>
        </div>
      ) : <p className="caption">Not enough outing history for a forecast.</p>,
      goals: (
        <section className="section">
          <h2>{isAll ? "Your totals" : "Your other goals"}</h2>
          {[1, 2, 3, 4].map((i) => (
            <div className="metric-row" key={i}>
              <div className="row between"><span>{METRICS[i].label}</span><strong className="valsm">{metricValue(v[i], i)}</strong></div>
              {isAll ? null : (
                <>
                  <Bar value={v[i]} max={goal[i]} />
                  <div className="row between caption"><span>Goal: {metricValue(goal[i], i)}</span><span>{Math.round((v[i] / goal[i]) * 100)}%</span></div>
                </>
              )}
            </div>
          ))}
        </section>
      ),
      days: (
        <section className="section">
          <h2>Your sport days</h2>
          <div className="grid3">
            <Stat label="Total" value={fmt(v[4])} />
            <Stat label="Bike" value={fmt(dayBike)} />
            <Stat label="Ski" value={fmt(daySki)} />
          </div>
          <span className="caption" style={{ marginTop: 7 }}>A calendar day counts once in the total.</span>
        </section>
      ),
      streak: (
        <section className="section">
          <h2>Your weekly streak</h2>
          <div className="grid2">
            <Stat label="Current streak" value={`${ws.current} weeks`} />
            <Stat label="Personal record" value={`${ws.best} weeks`} />
          </div>
          <div className="streak-strip">{ws.strip.map((b, i) => <i key={i} className={b ? "active" : ""} />)}</div>
          <span className="caption">Last 16 weeks · at least one activity in the week</span>
        </section>
      ),
      calendar: <section className="section"><h2>Activity calendar</h2>{calendarBlock()}</section>,
      harvest: (
        <section className="section">
          <h2>Your harvest</h2>
          {harvestSummary(harvestItems)}
          <button className="btn ghost full" onClick={() => openTab("harvest")}>See all awards <Icon name="chevron" size={16} /></button>
        </section>
      ),
    };
    return (
      <>
        <h1>Your sports year</h1>
        {sportFilters()}
        {yearTabs()}
        <div className="row between">
          <span className="caption">{usingLive ? "Loaded from your connected account" : sync ? "Just synced (sample)" : "Last sync: yesterday (sample)"}{offline ? " · Offline" : ""}</span>
          <button className="btnlink" onClick={() => openView("recap")}>Monthly recap <Icon name="play" size={15} /></button>
        </div>
        {sync && !seen ? (
          <div className="reward">
            <div className="reward-icons">
              <Badge type="QOM" size={65} />
              <Badge type="PB" size={65} />
              <Badge type="Ziel" size={65} />
              <span className="spark">✦</span>
              <span className="spark">✧</span>
            </div>
            <h2>What a harvest</h2>
            <p>3 new sample awards from your latest outing.</p>
            <button className="btn full" onClick={() => { setSeen(true); openTab("harvest"); }}>See awards</button>
            <button className="btn ghost full" onClick={() => setSeen(true)}>Dismiss</button>
          </div>
        ) : null}
        {modules.filter((m) => m.on).map((m) => <div key={m.id}>{parts[m.id]}</div>)}
        <p className="demo-info">{usingLive ? "Your activities · awards stay marked as sample until a provider confirms them" : "Sample data · personal preview · not live Garmin or Strava"}</p>
      </>
    );
  }

  function statRange(): [string, string, "week" | "month" | "year"] {
    if (period === "4w") return [shiftDay(anchor, -27), anchor, "week"];
    if (period === "all" || year === "All time") return ["2024-01-01", anchor, "year"];
    return [...bounds, "month"];
  }

  function stats() {
    const [from, to, mode] = statRange();
    const a = filterActs(acts, ids, from, to);
    const v = totals(a);
    const b = bins(a, from, to, metric, mode);
    const sel = Math.max(0, Math.min(barIndex, b.vals.length - 1));
    const elapsed = Math.max(1, (Date.parse(to) - Date.parse(from)) / 86400000 + 1);
    const week = elapsed / 7;
    const y = year === "All time" ? 2026 : Number(year);
    const end = y === 2026 ? anchor.slice(5) : "12-31";
    const left = filterActs(acts, ids, `${y}-01-01`, `${y}-${end}`);
    const right = filterActs(acts, ids, `${y - 1}-01-01`, `${y - 1}-${end}`);
    const x = totals(left)[metric];
    const z = totals(right)[metric];
    const ax = bins(left, `${y}-01-01`, `${y}-${end}`, metric);
    const bx = bins(right, `${y - 1}-01-01`, `${y - 1}-${end}`, metric);
    const records = [0, 1, 2, 3].map((i) => {
      const field = METRICS[i].key as "up" | "distanceM" | "minutes" | "down";
      const sorted = [...filterActs(acts, ids, "2024-01-01", anchor)].sort((p, q) => q[field] - p[field]);
      const best = sorted[0];
      const prev = sorted[1];
      if (!best) return null;
      const convert = (n: number) => n / (i === 1 ? 1000 : i === 2 ? 60 : 1);
      return (
        <div className="record" key={i}>
          <Badge type="PB" size={39} />
          <div className="grow">
            <span className="caption">{["Most ascent", "Longest activity (distance)", "Longest activity (time)", "Most descent"][i]} · {sportOf(best.sport).label}</span>
            <strong>{metricValue(convert(best[field]), i)}</strong>
            {prev ? <span className="caption">Previous: {metricValue(convert(prev[field]), i)}</span> : null}
          </div>
        </div>
      );
    });
    return (
      <>
        <h1>Statistics</h1>
        {sportFilters(true)}
        {yearTabs()}
        <div className="seg">
          {[["4w", "4 weeks"], ["year", "This year"], ["all", "All time"]].map(([v, l]) => (
            <button key={v} className={period === v ? "active" : ""} aria-pressed={period === v} onClick={() => { setPeriod(v); setBarIndex(v === "4w" ? 3 : 11); }}>{l}</button>
          ))}
        </div>
        <span className="sep-label">{from} – {to}</span>
        <div className="space" />
        <span className="caption">{METRICS[metric].label}</span>
        <div className="big">{metricValue(v[metric], metric)}</div>
        <div className="chips">
          {METRICS.map((m, i) => (
            <button key={m.key} className={`chip ${metric === i ? "active" : ""}`} aria-pressed={metric === i} onClick={() => setMetric(i)}>{m.label}</button>
          ))}
        </div>
        <Chart labels={b.labels} vals={b.vals} focus={sel} unit={METRICS[metric].unit} onPick={setBarIndex} />
        <div className="chart-detail"><span className="caption">{b.labels[sel]}</span><strong>{metricValue(b.vals[sel], metric)}</strong></div>
        <section className="section">
          <h2>Your totals</h2>
          {METRICS.map((m, i) => (
            <button key={m.key} className="summary-row" onClick={() => setMetric(i)}>
              <span>{m.label}</span><strong>{metricValue(v[i], i)}</strong><Icon name="chevron" size={16} />
            </button>
          ))}
        </section>
        <section className="section">
          <h2>Average per week</h2>
          <div className="grid2">
            {[0, 1, 2, 4].map((i) => <Stat key={i} label={METRICS[i].label} value={`${fmt(v[i] / week, 1)} ${METRICS[i].unit}`} />)}
          </div>
        </section>
        <section className="section">
          <h2>Year comparison</h2>
          <div className="row between"><Stat label={String(y)} value={metricValue(x, metric)} /><Stat label={String(y - 1)} value={metricValue(z, metric)} /></div>
          <div className="space" />
          <span className={`${x >= z ? "positive" : "subtle"} strong`}>{z ? `${x >= z ? "+" : ""}${fmt((x / z - 1) * 100, 1)}% vs previous year` : "No previous value"}</span>
          <Chart labels={ax.labels} vals={ax.vals} compare={bx.vals} focus={Math.min(compareIndex, ax.vals.length - 1)} unit={METRICS[metric].unit} onPick={setCompareIndex} />
          <div className="row between caption"><span>{y} · Red</span><span>{y - 1} · Grey</span></div>
          <button className="btn ghost full" onClick={() => openView("compare")}>Compare any dates <Icon name="chevron" size={16} /></button>
        </section>
        <section className="section">
          <h2>Ascent and descent</h2>
          <div className="grid2">
            <Stat label={<><Icon name="ascent" size={22} /> Ascent</>} value={`${fmt(v[0])} m`} />
            <Stat label={<><Icon name="descent" size={22} /> Descent</>} value={`${fmt(v[3])} m`} />
          </div>
          <Bar value={v[0]} max={Math.max(v[0], v[3])} color="#D54855" />
          <Bar value={v[3]} max={Math.max(v[0], v[3])} color="#648DA8" />
        </section>
        <section className="section"><h2>Personal records</h2>{records}</section>
        <p className="demo-info">Sample data · calculated from the same activity list</p>
      </>
    );
  }

  function activityCard(a: Activity) {
    const s = sportOf(a.sport);
    const linked = awards.filter((x) => x.activityId === a.id);
    return (
      <article className="activity-card" key={a.id}>
        <div className="athlete">
          <div className="avatar" aria-hidden>A</div>
          <div className="grow">
            <strong>Antonia</strong>
            <span className="caption">{formatLongDate(a.date)}</span>
            <span className="caption sport-line"><Icon name={s.icon} size={15} /> {s.label}{a.source === "mock" ? "" : ` · ${a.source === "strava" ? "Strava" : "Garmin"}`}</span>
          </div>
        </div>
        <button className="activity-title" onClick={() => { setDetail(a.id); setView("detail"); goTop(); }}><h2>{a.title}</h2></button>
        <div className="grid3 stats">
          <Stat label="Distance" value={`${fmt(a.distanceM / 1000, 1)} km`} cls="valsm" />
          <Stat label="Ascent" value={`${fmt(a.up)} m`} cls="valsm" />
          <Stat label="Time" value={hours(a.minutes)} cls="valsm" />
        </div>
        <button className="map-btn" onClick={() => { setDetail(a.id); setView("detail"); goTop(); }}><RouteMap activity={a} /></button>
        {linked.length ? <div className="achievement-inline">{linked.map((x) => <Badge key={x.id} type={x.type} size={28} />)}{linked.length} notable awards</div> : null}
        <button className="details-link" onClick={() => { setDetail(a.id); setView("detail"); goTop(); }}>Open activity <Icon name="chevron" size={17} /></button>
      </article>
    );
  }

  function activities() {
    const all = filterActs(acts, ids, ...bounds).filter((a) => !search || [a.title, sportOf(a.sport).label, a.date].join(" ").toLowerCase().includes(search.toLowerCase()));
    return (
      <>
        <div className="title-row"><h1>Activities</h1><Icon name="search" /></div>
        {sportFilters()}
        {yearTabs()}
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" value={search} placeholder="Search activities" aria-label="Search activities" onChange={(e) => setSearch(e.target.value)} />
        </label>
        <p className="caption">{all.length} personal activities · newest first</p>
        {all.slice(0, limit).map(activityCard)}
        {all.length > limit ? <button className="btn secondary full" onClick={() => setLimit(limit + 12)}>More activities</button> : null}
        {!all.length ? <p className="empty">No matching activities.</p> : null}
        <p className="demo-info">Sample data · no social feed</p>
      </>
    );
  }

  function activityDetail() {
    const a = acts.find((x) => x.id === detail) || acts[0];
    const s = sportOf(a.sport);
    const linked = awards.filter((x) => x.activityId === a.id);
    const matches = acts.filter((b) => b.route === a.route && b.sport === a.sport).sort((p, q) => q.date.localeCompare(p.date));
    return (
      <>
        <button className="btnlink" onClick={() => { setView(null); setTab("activities"); goTop(); }}><Icon name="left" size={18} /> Activities</button>
        <span className="caption">Antonia · {formatLongDate(a.date)} · {s.label}</span>
        <h1 className="detail-title">{a.title}</h1>
        <div className="grid3 stats">
          <Stat label="Distance" value={`${fmt(a.distanceM / 1000, 1)} km`} cls="valsm" />
          <Stat label="Ascent" value={`${fmt(a.up)} m`} cls="valsm" />
          <Stat label="Time" value={hours(a.minutes)} cls="valsm" />
        </div>
        <RouteMap activity={a} />
        <section className="section">
          <h2>Elevation profile</h2>
          <Profile distanceKm={a.distanceM / 1000} />
          <div className="grid2" style={{ marginTop: 12 }}>
            <Stat label="Ascent" value={`${fmt(a.up)} m`} />
            <Stat label="Descent" value={`${fmt(a.down)} m`} />
          </div>
        </section>
        <section className="section">
          <h2>More data</h2>
          <div className="grid2">
            <Stat label="Average speed" value={`${fmt(a.distanceM / 1000 / (a.minutes / 60), 1)} km/h`} />
            <Stat label="Heart rate" value="—" />
            <Stat label="Power" value="—" />
          </div>
          <p className="caption">No sensor values in this sample.</p>
        </section>
        {linked.length ? <section className="section"><h2>Awards</h2>{linked.map(awardRow)}</section> : null}
        <section className="section">
          <h2>Segments</h2>
          <p className="caption">Fictional segment results, shown only to illustrate the detail flow.</p>
          {SEGMENTS.map((seg, i) => (
            <button key={seg.name} className="summary-row" onClick={() => { setSegment(i); setView("segment"); goTop(); }}>
              <Badge type={["PR", "2nd", "3rd"][i]} size={38} />
              <span className="grow"><strong>{seg.name}</strong><span className="caption">{seg.dist} km · {seg.grade}%</span></span>
              <strong>{Math.floor(seg.times[4] / 60)}:{String(seg.times[4] % 60).padStart(2, "0")}</strong>
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </section>
        <section className="section">
          <h2>Matched activities</h2>
          <p className="caption">Repeated whole routes, separate from segments.</p>
          {matches.length < 2 ? <p className="caption">Fewer than two comparable efforts.</p> : (
            <button className="btn secondary full" onClick={() => { setEffort(0); setView("matched"); goTop(); }}>{matches.length} matching activities <Icon name="chevron" size={16} /></button>
          )}
        </section>
        <p className="demo-info">GPS, sensors, and segments are not connected.</p>
      </>
    );
  }

  function segmentDetail() {
    const s = SEGMENTS[segment];
    const best = Math.min(...s.times);
    const minsec = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    const rows = LEADERS.filter((a) =>
      (gender === "All" || gender === a[1]) &&
      (age === "All" || (age === "18–34" ? a[2] < 35 : age === "35–44" ? a[2] >= 35 && a[2] <= 44 : a[2] >= 45)) &&
      (weight === "All" || (weight === "<60" ? a[3] < 60 : weight === "60–69" ? a[3] >= 60 && a[3] < 70 : a[3] >= 70)) &&
      (rankPeriod === "All" || rankPeriod === "Year" || a[6] === 12) &&
      (!following || a[5]),
    );
    return (
      <>
        <button className="btnlink" onClick={() => openView("detail")}><Icon name="left" size={18} /> Activity</button>
        <h1>{s.name}</h1>
        <label className="field">Segment
          <select value={segment} onChange={(e) => setSegment(Number(e.target.value))} aria-label="Segment">
            {SEGMENTS.map((seg, i) => <option key={seg.name} value={i}>{seg.name}</option>)}
          </select>
        </label>
        <div className="grid3" style={{ marginTop: 14 }}>
          <Stat label="Distance" value={`${s.dist} km`} />
          <Stat label="Average grade" value={`${s.grade}%`} />
          <Stat label="Ascent" value={`${s.up} m`} />
        </div>
        <Profile distanceKm={s.dist} />
        <div className="grid2">
          <div className="row"><Badge type="QOM" size={46} /><Stat label="QOM" value={minsec(best - 62)} /></div>
          <div className="row"><Badge type="PR" size={46} /><Stat label="Your record" value={minsec(best)} /></div>
        </div>
        <section className="section">
          <h2>Your efforts</h2>
          {s.times.map((t, i) => <div className="summary-row" key={t}><span>{["Aug", "Sep", "Oct", "Nov", "Dec"][i]} 2026</span><strong>{minsec(t)}</strong></div>)}
        </section>
        <section className="section">
          <h2>Leaderboard</h2>
          <div className="seg">
            {[["All", "All"], ["Women", "Women"], ["Men", "Men"]].map(([v, l]) => (
              <button key={v} className={gender === v ? "active" : ""} aria-pressed={gender === v} onClick={() => setGender(v)}>{l}</button>
            ))}
          </div>
          <div className="leaderboard">
            <label className="field">Age group
              <select value={age} aria-label="Age group" onChange={(e) => setAge(e.target.value)}>{["All", "18–34", "35–44", "45+"].map((v) => <option key={v}>{v}</option>)}</select>
            </label>
            <label className="field">Weight class
              <select value={weight} aria-label="Weight class" onChange={(e) => setWeight(e.target.value)}>
                <option value="All">All</option><option value="<60">Under 60 kg</option><option value="60–69">60–69 kg</option><option value="70+">70+ kg</option>
              </select>
            </label>
            <label className="field">Period
              <select value={rankPeriod} aria-label="Ranking period" onChange={(e) => setRankPeriod(e.target.value)}>
                <option value="All">All time</option><option value="Year">This year</option><option value="Month">This month</option>
              </select>
            </label>
            <label className="field">Athletes
              <select value={String(following)} aria-label="Athletes" onChange={(e) => setFollowing(e.target.value === "true")}>
                <option value="false">All</option><option value="true">Followed</option>
              </select>
            </label>
          </div>
          <p className="caption" style={{ marginTop: 10 }}>{rows.length} fictional athletes</p>
          {rows.map((r, i) => (
            <div className="award-row" key={r[0]}>
              <span className="rank">{i + 1}</span>
              <span className="grow"><strong>{r[0]}</strong></span>
              {r[0] === "Julia K." || r[0] === "Lukas M." ? <Badge type={r[1] === "Women" ? "QOM" : "KOM"} size={36} /> : r[0] === "Antonia" ? <Badge type="PR" size={36} /> : null}
              <strong>{minsec(best + r[4])}</strong>
            </div>
          ))}
        </section>
        <p className="demo-info">Fictional leaderboard · not a real ranking.</p>
      </>
    );
  }

  function matched() {
    const a = acts.find((x) => x.id === detail) || acts[0];
    const arr = acts.filter((b) => b.route === a.route && b.sport === a.sport).sort((p, q) => q.date.localeCompare(p.date));
    if (arr.length < 2) return <p className="empty">Fewer than two comparable efforts.</p>;
    const speeds = arr.map((x) => x.distanceM / 1000 / (x.minutes / 60));
    const best = Math.max(...speeds);
    const idx = Math.min(effort, arr.length - 1);
    return (
      <>
        <button className="btnlink" onClick={() => openView("detail")}><Icon name="left" size={18} /> Activity</button>
        <h1>Matched activities</h1>
        <p className="caption">{a.title} · {arr.length} repeated whole activities · sample grouping</p>
        <div className="space" />
        <Stat label="Average speed" value={`${fmt(speeds[idx], 1)} km/h`} cls="big" />
        <Chart labels={arr.map((x) => x.date.slice(0, 7))} vals={speeds} focus={idx} unit="km/h" onPick={setEffort} />
        {arr.map((r, i) => (
          <button key={r.id} className="summary-row" onClick={() => setEffort(i)}>
            <span className="grow"><strong>{formatLongDate(r.date)}</strong><span className="caption">{hours(r.minutes)}</span></span>
            {speeds[i] === best ? <Badge type="PR" size={30} /> : null}
            <strong>{fmt(speeds[i], 1)} km/h</strong>
          </button>
        ))}
        <p className="demo-info">The chart shows whole activities, not segment times.</p>
      </>
    );
  }

  function harvestScreen() {
    const visible = harvestItems.filter((x) => filter === "All" || x.type === filter);
    return (
      <>
        <h1>Harvest</h1>
        <p className="caption">Your sporting awards.</p>
        {sportFilters(true)}
        {yearTabs()}
        <div className="badge-hero">
          <img src="/assets/strawberry.svg" alt="" width={76} height={76} />
          <div className="value">{harvestItems.length} awards</div>
          <span className="caption">Your harvest · {year}</span>
        </div>
        {harvestSummary(harvestItems, true)}
        <section className="section">
          <h2>Your collection</h2>
          <div className="chips">
            {["All", "QOM", "PB", "Ziel", "Serie"].map((x) => (
              <button key={x} className={`chip ${filter === x ? "active" : ""}`} aria-pressed={filter === x} onClick={() => setFilter(x)}>{x === "Ziel" ? "Milestone" : x === "Serie" ? "Streak" : x === "PB" ? "PB" : x}</button>
            ))}
          </div>
          {visible.map(awardRow)}
          {!visible.length ? <p className="empty">No awards in this selection.</p> : null}
        </section>
        <p className="demo-info">Fictional awards · original vector marks</p>
      </>
    );
  }

  function compare() {
    const valid = compareA <= compareB && compareC <= compareD;
    const a = totals(filterActs(acts, ids, compareA, compareB));
    const b = totals(filterActs(acts, ids, compareC, compareD));
    return (
      <>
        <button className="btnlink" onClick={() => openTab("stats")}><Icon name="left" size={18} /> Statistics</button>
        <h1>Date comparison</h1>
        {sportFilters(true)}
        <h3>Range A</h3>
        <div className="date-pair">
          <label className="field">From<input type="date" value={compareA} onChange={(e) => setCompareA(e.target.value)} /></label>
          <label className="field">To<input type="date" value={compareB} onChange={(e) => setCompareB(e.target.value)} /></label>
        </div>
        <div className="space" />
        <h3>Range B</h3>
        <div className="date-pair">
          <label className="field">From<input type="date" value={compareC} onChange={(e) => setCompareC(e.target.value)} /></label>
          <label className="field">To<input type="date" value={compareD} onChange={(e) => setCompareD(e.target.value)} /></label>
        </div>
        {!valid ? <p className="empty">Choose ranges that start on or before they end.</p> : METRICS.map((m, i) => (
          <section className="section" key={m.key}>
            <h2>{m.label}</h2>
            <div className="row between"><strong>A · {metricValue(a[i], i)}</strong><span className="caption">{b[i] ? `${fmt((a[i] / b[i] - 1) * 100, 1)}%` : "No comparison value"}</span></div>
            <Bar value={a[i]} max={Math.max(a[i], b[i], 1)} />
            <div className="row between"><span>B</span><strong>{metricValue(b[i], i)}</strong></div>
            <Bar value={b[i]} max={Math.max(a[i], b[i], 1)} color="#a4aab5" />
          </section>
        ))}
        <p className="demo-info">Values come from dated sample activities.</p>
      </>
    );
  }

  function recap() {
    const from = recapMonth + "-01";
    const end = new Date(Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)), 0));
    const to = dateISO(end.getTime());
    const v = totals(filterActs(acts, ids, from, to));
    const current = slide % 4;
    const colors = ["#793349", "#354F45", "#344B66", "#62445D"];
    const value = [fmt(v[4]), fmt(v[0]), fmt(v[1], 1), fmt(v[2], 1)][current];
    const month = formatMonth(recapMonth);
    return (
      <>
        <button className="btnlink" onClick={() => openTab("home")}><Icon name="left" size={18} /> Today</button>
        <h1>Monthly recap</h1>
        {sportFilters(true)}
        <div className="row between">
          <button className="iconbtn" aria-label="Previous month" onClick={() => shiftMonth("recap", -1)}><Icon name="left" /></button>
          <strong>{month}</strong>
          <button className="iconbtn" aria-label="Next month" onClick={() => shiftMonth("recap", 1)}><Icon name="chevron" /></button>
        </div>
        <div className="recap" style={{ background: colors[current] }}>
          <div className="caption">{month.toUpperCase()} · {current + 1}/4</div>
          <div className="recap-bars">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= current ? "active" : ""} />)}</div>
          <svg className="art" viewBox="0 0 300 145" aria-hidden>
            <circle cx="225" cy="32" r="23" fill="#F7C2A0" />
            <path d="M0 145L75 40L125 105L195 12L300 145Z" fill="#ffffff38" />
            <path d="M0 145L75 91L130 139L210 70L300 145Z" fill="#ffffff55" />
            <path d="M20 145L75 125L130 140L195 65L210 70" stroke="#fff" strokeWidth="2.5" strokeDasharray="5 5" fill="none" />
          </svg>
          <h2>{["Your month", "Climbing high", "Out and about", "Time for adventure"][current]}</h2>
          <div className="big">{value}</div>
          <div className="slide-caption">{["Sport days", "Metres of ascent", "Kilometres", "Hours"][current]}</div>
          <div className="row">
            <button className="btn secondary" aria-label="Previous slide" onClick={() => setSlide((slide + 3) % 4)}><Icon name="left" /></button>
            <button className="btn secondary" onClick={() => setPlaying(!playing)}><Icon name={playing ? "pause" : "play"} /> {playing ? "Pause" : "Play"}</button>
            <button className="btn secondary" aria-label="Next slide" onClick={() => setSlide((slide + 1) % 4)}><Icon name="chevron" /></button>
          </div>
        </div>
      </>
    );
  }

  function settings() {
    return (
      <>
        <h1>Settings</h1>
        <ConnectSources onActivities={(rows) => setLive(rows)} />
        <section className="section">
          <h2>Customise Today</h2>
          {modules.map((m, i) => (
            <div className="control-row" key={m.id}>
              <label className="checkbox-label">
                <input type="checkbox" checked={m.on} onChange={(e) => setModules(modules.map((x) => x.id === m.id ? { ...x, on: e.target.checked } : x))} />
                {MODULES[m.id]}
              </label>
              <button className="order-btn" aria-label="Move up" disabled={i === 0} onClick={() => setModules((list) => { const n = list.slice(); [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })}><Icon name="up" size={17} /></button>
              <button className="order-btn" aria-label="Move down" disabled={i === modules.length - 1} onClick={() => setModules((list) => { const n = list.slice(); [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })}><Icon name="down" size={17} /></button>
            </div>
          ))}
        </section>
        <section className="section">
          <h2>Edit annual goals</h2>
          {sportFilters()}
          {yearTabs()}
          {year === "All time" ? <p className="caption">Choose a year to edit annual goals. All time has no annual target.</p> : METRICS.map((m, i) => (
            <label className="control-row" key={m.key}>
              <span>{m.label} ({m.unit})</span>
              <input type="number" min={1} aria-label={m.label} value={goal[i]} onChange={(e) => {
                const next = goal.slice() as GoalVector;
                next[i] = Math.max(1, Number(e.target.value) || 1);
                setGoals({ ...goals, [scopeKey]: next });
              }} />
            </label>
          ))}
        </section>
        <section className="section">
          <h2>Sample sync</h2>
          <p className="caption">Adds one fictional tour and three mock awards. It does not contact Strava or Garmin. Running it again stays quiet.</p>
          <button className="btn full" disabled={sync} onClick={() => { setSync(true); setSeen(false); setYear("2026"); setGroup("All"); setSub([]); openTab("home"); }}>
            <Icon name="refresh" size={18} /> Sync a new activity
          </button>
          <button className="btn secondary full" onClick={() => { setSync(false); setSeen(false); }}>Reset sample</button>
        </section>
        <button className="btn full" onClick={() => openTab("home")}>Done</button>
      </>
    );
  }

  const body = view === "settings" ? settings()
    : view === "detail" ? activityDetail()
    : view === "segment" ? segmentDetail()
    : view === "matched" ? matched()
    : view === "recap" ? recap()
    : view === "compare" ? compare()
    : tab === "home" ? home()
    : tab === "stats" ? stats()
    : tab === "activities" ? activities()
    : harvestScreen();

  const nav: [Tab, string, string][] = [["home", "Today", "house"], ["stats", "Statistics", "chart"], ["activities", "Activities", "activity"], ["harvest", "Harvest", "trophy"]];

  return (
    <div className="shell">
      <header>
        <div className="brand"><img src="/assets/strawberry.svg" alt="" width={26} height={26} />STRAWBERRY EXPRESS</div>
        <div className="right">
          <button className="iconbtn" aria-label="Monthly recap" onClick={() => openView("recap")}><Icon name="calendar" /></button>
          <button className="iconbtn" aria-label="Settings" onClick={() => openView("settings")}><Icon name="settings" /></button>
        </div>
      </header>
      <main ref={mainRef}>{body}</main>
      <nav aria-label="Primary">
        {nav.map(([id, label, icon]) => (
          <button key={id} className={tab === id ? "active" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => openTab(id)}>
            <Icon name={icon} size={23} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
