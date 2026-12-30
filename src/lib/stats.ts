// Chart numbers, counted from the business's own leads, calls, jobs and ad results.
import type { State } from "./store";

const DAY = 86_400_000;
/** Local calendar day, e.g. 2026-12-21. */
export const dayKey = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export interface Day extends Record<string, unknown> { date: string; label: string; leads: number; calls: number; answered: number; missed: number; booked: number; spend: number }

/** One row per day for the last `days` days, ending `skip` days ago. */
export function daily(s: State, days: number, skip = 0): Day[] {
  const noon = new Date();
  noon.setHours(12, 0, 0, 0); // stepping from noon keeps clock changes from skipping a day
  const rows = Array.from({ length: days }, (_, i): Day => {
    const d = new Date(noon.getTime() - (days - 1 - i + skip) * DAY);
    return { date: dayKey(d), label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), leads: 0, calls: 0, answered: 0, missed: 0, booked: 0, spend: 0 };
  });
  const by = new Map(rows.map((r) => [r.date, r]));
  const add = (key: string, field: "leads" | "calls" | "answered" | "missed" | "booked" | "spend", n = 1) => { const r = by.get(key); if (r) r[field] += n; };
  s.leads.forEach((l) => add(dayKey(l.createdAt), "leads"));
  s.calls.forEach((c) => { add(dayKey(c.at), "calls"); add(dayKey(c.at), c.outcome === "Answered" ? "answered" : "missed"); });
  s.jobs.forEach((j) => j.bookedAt && add(dayKey(j.bookedAt), "booked"));
  s.adStats.forEach((a) => add(a.date, "spend", a.spend));
  return rows;
}

export const sum = (rows: Day[], field: "leads" | "calls" | "booked" | "spend" | "missed") => rows.reduce((n, r) => n + r[field], 0);
/** Percent change, or undefined when there is nothing to compare with. */
export const delta = (now: number, before: number) => (before ? ((now - before) / before) * 100 : undefined);

export interface Month extends Record<string, unknown> { key: string; month: string; leads: number; spend: number; revenue: number }

/** The last 12 months. Revenue = value of jobs in the month they were booked. */
export function monthly(s: State): Month[] {
  const now = new Date();
  const rows = Array.from({ length: 12 }, (_, i): Month => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    return { key: dayKey(d).slice(0, 7), month: d.toLocaleDateString("en-US", { month: "short" }), leads: 0, spend: 0, revenue: 0 };
  });
  const by = new Map(rows.map((r) => [r.key, r]));
  const add = (date: string, field: "leads" | "spend" | "revenue", n: number) => { const r = by.get(date.slice(0, 7)); if (r) r[field] += n; };
  s.leads.forEach((l) => add(dayKey(l.createdAt), "leads", 1));
  s.adStats.forEach((a) => add(a.date, "spend", a.spend));
  s.jobs.forEach((j) => j.bookedAt && j.stage !== "Lost" && add(dayKey(j.bookedAt), "revenue", j.value));
  return rows;
}

/** One campaign's totals over the last 30 days. */
export function campaignTotals(s: State, id: string) {
  const since = dayKey(new Date(Date.now() - 29 * DAY));
  const t = { spend: 0, impressions: 0, clicks: 0, leads: 0 };
  for (const a of s.adStats) if (a.campaignId === id && a.date >= since) { t.spend += a.spend; t.impressions += a.impressions; t.clicks += a.clicks; t.leads += a.leads; }
  return t;
}
/** This calendar month's spend, to compare with the monthly budget. */
export const monthSpend = (s: State, id: string) => {
  const m = dayKey(new Date()).slice(0, 7);
  return s.adStats.reduce((n, a) => (a.campaignId === id && a.date.startsWith(m) ? n + a.spend : n), 0);
};
