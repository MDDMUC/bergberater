import type { Activity } from "./types";

/** Server-side adapter contract. The browser ships only the mock implementation. */
export type SyncStatus = "idle" | "ok" | "stale" | "error" | "disconnected";

export type ProviderConnection = {
  provider: "garmin" | "strava";
  status: SyncStatus;
  lastSuccess: string | null;
  cursor: string | null;
};

export interface ActivityProvider {
  readonly id: "mock" | "garmin" | "strava";
  connection(): ProviderConnection;
  /** Idempotent pull. Must not be called from the browser with secrets. */
  pull(cursor: string | null): Promise<{ activities: Activity[]; nextCursor: string | null }>;
}

export const mockConnections: ProviderConnection[] = [
  { provider: "garmin", status: "disconnected", lastSuccess: null, cursor: null },
  { provider: "strava", status: "disconnected", lastSuccess: null, cursor: null },
];
