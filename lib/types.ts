export type SportId = "mtb" | "emtb" | "road" | "ebike" | "tour" | "ski";
export type SportGroup = "Bike" | "Ski";
export type AwardType = "QOM" | "KOM" | "PB" | "PR" | "Ziel" | "Serie" | "2nd" | "3rd" | "LL" | "Challenge";
export type MetricIndex = 0 | 1 | 2 | 3 | 4;

export type Activity = {
  id: string;
  date: string;
  sport: SportId;
  title: string;
  up: number;
  down: number;
  distanceM: number;
  minutes: number;
  source: "mock" | "strava" | "garmin";
  route: string;
};

export type Award = {
  id: string;
  type: AwardType;
  title: string;
  sport: SportId | null;
  date: string;
  activityId?: string;
};

export type SportDef = {
  id: SportId;
  label: string;
  group: SportGroup;
  icon: string;
  /** [ascent m, descent m, distance km, hours, sport-day count] used only to shape fixtures. */
  target: [number, number, number, number, number];
};

export type ModuleId = "elevation" | "forecast" | "goals" | "days" | "streak" | "calendar" | "harvest";

export type ModulePref = { id: ModuleId; on: boolean };

export type GoalVector = [number, number, number, number, number];
