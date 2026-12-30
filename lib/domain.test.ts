import assert from "node:assert/strict";
import test from "node:test";
import { bins, filterActs, isoWeek, selectedSports, totals, weeks } from "./domain.ts";
import { AWARDS, FIXTURES, SYNC_ACTIVITY } from "./fixtures.ts";

test("unique sport days count a date once", () => {
  const ids = selectedSports("All", []);
  const rows = filterActs(FIXTURES, ids, "2026-01-01", "2026-12-28");
  const t = totals(rows);
  assert.equal(t[4], new Set(rows.map((a) => a.date)).size);
  assert.ok(t[4] < rows.length);
});

test("incomplete current week does not zero an active streak", () => {
  const ids = selectedSports("All", []);
  const w = weeks(filterActs(FIXTURES, ids, "2024-01-01", "2026-12-28"), "2026-12-28");
  assert.ok(w.current >= 1);
  assert.ok(w.best >= w.current);
  assert.equal(w.strip.length, 16);
  assert.equal(isoWeek("2026-12-28"), "2026-12-28");
});

test("monthly bins sum to the annual ascent", () => {
  const ids = selectedSports("Bike", []);
  const rows = filterActs(FIXTURES, ids, "2026-01-01", "2026-12-28");
  const b = bins(rows, "2026-01-01", "2026-12-28", 0, "month");
  const sum = b.vals.reduce((a, n) => a + n, 0);
  assert.equal(Math.round(sum), Math.round(totals(rows)[0]));
});

test("all-time filter excludes nothing in range and awards keep their year", () => {
  const ids = selectedSports("All", []);
  const rows = filterActs([...FIXTURES, SYNC_ACTIVITY], ids, "2024-01-01", "2026-12-29");
  assert.ok(rows.some((a) => a.date.startsWith("2024")));
  assert.ok(rows.some((a) => a.id === SYNC_ACTIVITY.id));
  assert.equal(AWARDS.filter((a) => a.date.startsWith("2025")).length, 2);
});

test("mock source is marked", () => {
  assert.ok(FIXTURES.every((a) => a.source === "mock"));
});
