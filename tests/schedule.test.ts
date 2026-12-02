import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, diffDays, isISODate, relDay, weekStart, weekday } from "../src/lib/learn/dates";
import { buildSchedule, estimateEnd, hoursForDeadline, normalizeWeek, parseCustomTopics, weekHoursFrom } from "../src/lib/learn/schedule";
import { fmtHours, longestStreak, planStats, streak } from "../src/lib/learn/analytics";

// 2026-11-30 is a Monday.
const MON = "2026-11-30";

test("date helpers handle month and year boundaries", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-03-01", -1), "2028-02-29");
  assert.equal(diffDays("2026-12-01", "2026-12-31"), 30);
  assert.equal(weekday(MON), 1);
  assert.equal(weekStart("2026-12-06"), MON);
  assert.ok(isISODate("2026-02-28"));
  assert.ok(!isISODate("2026-02-30"));
  assert.equal(relDay("2026-12-01", "2026-12-02"), "Yesterday");
});

test("week settings are normalised to 15-minute steps and capped", () => {
  assert.deepEqual(weekHoursFrom(2, [1, 3]), [0, 2, 0, 2, 0, 0, 0]);
  assert.deepEqual(normalizeWeek([0, 1.1, 20, -1, "2", 0, 0]), [0, 1, 16, 0, 2, 0, 0]);
  assert.equal(normalizeWeek([0, 0, 0, 0, 0, 0, 0]), null);
  assert.equal(normalizeWeek([1, 2]), null);
});

test("buildSchedule lays topics out back to back on study days only", () => {
  const week = weekHoursFrom(2, [1, 2, 3, 4, 5]); // 2 h on weekdays
  const s = buildSchedule([2, 3, 1], MON, week);
  assert.deepEqual(s, [
    { start: MON, end: MON },
    { start: "2026-12-01", end: "2026-12-02" },
    { start: "2026-12-02", end: "2026-12-02" },
  ]);
  for (const r of s) assert.ok(weekday(r.start) >= 1 && weekday(r.start) <= 5, "never starts on a weekend");
  // 12 hours from Friday: Fri 2 h, Mon-Thu 8 h, Fri 2 h
  assert.equal(estimateEnd(12, "2026-12-04", week), "2026-12-11");
});

test("hoursForDeadline rounds up to 15 minutes and handles no study days", () => {
  assert.equal(hoursForDeadline(10, MON, "2026-12-04", [1, 2, 3, 4, 5]), 2);
  assert.equal(hoursForDeadline(10, MON, "2026-12-02", [1, 2, 3]), 3.5);
  assert.equal(hoursForDeadline(10, "2026-12-05", "2026-12-06", [1]), null);
});

test("parseCustomTopics reads modules, hours and indented subtopics", () => {
  const items = parseCustomTopics("# Basics\n- Variables | 2\n  - let and const\n1. Loops\n# Next\nFunctions | 0\n");
  assert.equal(items.length, 3);
  assert.deepEqual(items[0], { module: "Basics", title: "Variables", hours: 2, subtopics: ["let and const"] });
  assert.equal(items[1].hours, 1, "missing hours default to 1");
  assert.equal(items[2].module, "Next");
  assert.equal(items[2].hours, 1, "zero hours default to 1");
});

test("streaks count consecutive study days", () => {
  const days = new Set(["2026-11-30", "2026-12-01", "2026-12-02"]);
  assert.equal(streak(days, "2026-12-02"), 3);
  assert.equal(streak(days, "2026-12-03"), 3, "today not studied yet keeps yesterday's streak");
  assert.equal(streak(days, "2026-12-05"), 0);
  assert.equal(longestStreak(["2026-11-01", "2026-11-02", "2026-11-05", "2026-11-06", "2026-11-07"]), 3);
  assert.equal(fmtHours(0.5), "30m");
  assert.equal(fmtHours(1.5), "1h 30m");
});

test("planStats reports progress and status", () => {
  const plan = { start_date: MON, hours_per_day: 2, study_days: [1, 2, 3, 4, 5], status: "active" };
  const items = [
    { est_hours: 2, scheduled_start: MON, scheduled_end: MON, completed_on: MON },
    { est_hours: 2, scheduled_start: "2026-12-01", scheduled_end: "2026-12-01", completed_on: null },
  ];
  const late = planStats(plan, items, "2026-12-03");
  assert.equal(late.done, 1);
  assert.equal(late.pct, 50);
  assert.equal(late.overdue, 1);
  assert.equal(late.status, "behind");
  const done = planStats(plan, items.map((i) => ({ ...i, completed_on: i.scheduled_end })), "2026-12-03");
  assert.equal(done.status, "completed");
  assert.equal(done.pct, 100);
});
