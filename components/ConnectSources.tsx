"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Activity } from "@/lib/types";

type Status = { strava: boolean; garmin: boolean; stravaConfigured: boolean };

export function ConnectSources({ onActivities }: { onActivities: (rows: Activity[] | null, note: string) => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const res = await fetch("/api/connect/status");
    const next = (await res.json()) as Status;
    setStatus(next);
    if (next.strava || next.garmin) await pull();
    else onActivities(null, "");
  }

  async function pull() {
    setBusy(true);
    const res = await fetch("/api/activities");
    const body = await res.json();
    setBusy(false);
    const errors = (body.errors || []) as string[];
    const skipped = Number(body.skipped || 0);
    const rows = (body.activities || []) as Activity[];
    const note = [
      errors[0],
      skipped ? `${skipped} activities are outside the six sports and were left out.` : "",
      rows.length ? `${rows.length} activities loaded.` : "No matching activities yet.",
    ].filter(Boolean).join(" ");
    setMessage(note);
    onActivities(rows.length ? rows : null, note);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) setMessage(params.get("error") || "");
    refresh().catch(() => setMessage("The connection status could not be loaded."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveGarmin(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const res = await fetch("/api/garmin/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey: key }) });
    const body = await res.json().catch(() => ({}));
    setKey("");
    setBusy(false);
    if (!res.ok) {
      setMessage(body.error || "Garmin did not connect.");
      return;
    }
    await refresh();
  }

  async function disconnect(provider: "strava" | "garmin") {
    await fetch("/api/connect/disconnect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider }) });
    setMessage("");
    await refresh();
  }

  return (
    <section className="section">
      <h2>Data sources</h2>
      <div className="summary-row">
        <span>Strava</span>
        <span className="caption">{status?.strava ? "Connected" : "Not connected"}</span>
      </div>
      {status?.strava ? (
        <button className="btn secondary full" onClick={() => disconnect("strava")}>Disconnect Strava</button>
      ) : status?.stravaConfigured ? (
        <a className="btn full" href="/api/strava/start">Log in with Strava</a>
      ) : (
        <p className="caption">Strava login needs this app’s client ID and secret in the server environment. Antonia then signs in on Strava’s own page. The app asks only to read activities.</p>
      )}
      <div className="summary-row">
        <span>Garmin Connect</span>
        <span className="caption">{status?.garmin ? "Connected" : "Not connected"}</span>
      </div>
      <p className="caption">Garmin does not offer a password login for this app. Antonia creates a Personal API key while logged in on Garmin’s website, then pastes it here. The key stays in an encrypted cookie on this server and is not shown again.</p>
      {status?.garmin ? (
        <button className="btn secondary full" onClick={() => disconnect("garmin")}>Disconnect Garmin</button>
      ) : (
        <form onSubmit={saveGarmin}>
          <label className="field">Personal API key
            <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} aria-label="Garmin Personal API key" />
          </label>
          <button className="btn full" type="submit" disabled={busy || key.trim().length < 20}>Save Garmin key</button>
          <a className="btnlink" href="https://connect.garmin.com/app/settings/personalApiToken" target="_blank" rel="noreferrer">Create a key on Garmin Connect</a>
        </form>
      )}
      {(status?.strava || status?.garmin) ? <button className="btn secondary full" disabled={busy} onClick={() => pull()}>{busy ? "Loading…" : "Refresh activities"}</button> : null}
      {message ? <p className="caption">{message}</p> : null}
    </section>
  );
}
