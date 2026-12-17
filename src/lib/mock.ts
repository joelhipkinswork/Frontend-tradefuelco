// Sample data for screens whose backend services don't exist yet (leads, calls,
// campaigns, reports…). Swap each export for an API call when its service lands.
// Seeded so the numbers stay the same between reloads; dates are relative to now
// (screens behind sign-in only render in the browser, so no hydration mismatch).

let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)]!;
const between = (min: number, max: number) => Math.round(min + rand() * (max - min));
const NOW = Date.now();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const FIRST = ["James", "Maria", "Robert", "Linda", "Michael", "Sarah", "David", "Karen", "Chris", "Emily", "Daniel", "Jessica", "Mark", "Ashley", "Paul", "Amanda", "Kevin", "Nicole", "Brian", "Megan"];
const LAST = ["Johnson", "Garcia", "Miller", "Davis", "Wilson", "Moore", "Taylor", "Anderson", "Thomas", "Martin", "Lee", "Clark", "Lewis", "Walker", "Hall", "Young"];
const CITIES = ["Austin", "Round Rock", "Cedar Park", "Georgetown", "Pflugerville", "Leander", "Kyle", "Buda"];
export const SERVICES = ["Roof replacement", "Roof repair", "HVAC install", "AC repair", "Kitchen remodel", "Bathroom remodel", "Water heater", "Gutters"] as const;
export const SOURCES = ["Google Ads", "Meta Ads", "Google LSA", "Organic", "Landing page", "Referral"] as const;
export const LEAD_STATUSES = ["New", "Contacted", "Qualified", "Booked", "Won", "Lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type Source = (typeof SOURCES)[number];

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  service: string;
  source: Source;
  status: LeadStatus;
  value: number;
  createdAt: string;
  notes: string;
}

export const leads: Lead[] = Array.from({ length: 48 }, (_, i) => {
  const first = pick(FIRST), last = pick(LAST);
  return {
    id: `L-${1040 - i}`,
    name: `${first} ${last}`,
    phone: `(512) ${between(200, 989)}-${String(between(1000, 9999))}`,
    email: `${first}.${last}@example.com`.toLowerCase(),
    city: pick(CITIES),
    service: pick(SERVICES),
    source: pick(SOURCES),
    status: i < 6 ? "New" : pick(LEAD_STATUSES),
    value: between(8, 180) * 100,
    createdAt: ago(i * between(60, 420) + between(5, 50)),
    notes: pick(["Wants a quote this week.", "Insurance claim after hail storm.", "Asked about financing.", "Prefers text over calls.", "Comparing 3 contractors."]),
  };
});

export interface Call {
  id: string;
  caller: string;
  phone: string;
  source: Source;
  durationSec: number;
  outcome: "Answered" | "Missed" | "Voicemail";
  firstTime: boolean;
  at: string;
}

export const calls: Call[] = Array.from({ length: 36 }, (_, i) => ({
  id: `C-${900 - i}`,
  caller: `${pick(FIRST)} ${pick(LAST)}`,
  phone: `(512) ${between(200, 989)}-${between(1000, 9999)}`,
  source: pick(SOURCES),
  durationSec: between(0, 1) ? between(40, 620) : between(0, 30),
  outcome: pick(["Answered", "Answered", "Answered", "Missed", "Voicemail"] as const),
  firstTime: rand() > 0.35,
  at: ago(i * between(40, 300) + 3),
}));

export interface Campaign {
  id: string;
  name: string;
  channel: "Google Ads" | "Meta Ads" | "Google LSA";
  status: "Active" | "Paused" | "Learning";
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
}

export const campaigns: Campaign[] = [
  { id: "g1", name: "Roof Replacement — Search", channel: "Google Ads", status: "Active", budget: 4500, spend: 3820, impressions: 48210, clicks: 2140, leads: 61 },
  { id: "g2", name: "Storm Damage — Search", channel: "Google Ads", status: "Active", budget: 2500, spend: 2310, impressions: 21980, clicks: 1180, leads: 38 },
  { id: "l1", name: "Local Services Ads", channel: "Google LSA", status: "Active", budget: 2000, spend: 1645, impressions: 9800, clicks: 610, leads: 44 },
  { id: "m1", name: "Homeowners 30mi — Lead Form", channel: "Meta Ads", status: "Learning", budget: 1800, spend: 940, impressions: 88400, clicks: 1420, leads: 27 },
  { id: "m2", name: "Retargeting — Site Visitors", channel: "Meta Ads", status: "Active", budget: 600, spend: 512, impressions: 31200, clicks: 480, leads: 9 },
  { id: "g3", name: "HVAC Brand Terms", channel: "Google Ads", status: "Paused", budget: 800, spend: 210, impressions: 3100, clicks: 190, leads: 4 },
];

/** Last 30 days of leads / spend for the overview chart. */
export const daily = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(NOW - (29 - i) * 86_400_000);
  const weekend = [0, 6].includes(d.getUTCDay());
  const leadsN = between(weekend ? 2 : 5, weekend ? 7 : 13);
  return {
    date: d.toISOString().slice(0, 10),
    label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
    leads: leadsN,
    calls: leadsN + between(1, 6),
    spend: between(260, 420),
    booked: Math.round(leadsN * (0.3 + rand() * 0.2)),
  };
});

export const monthly = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, i) => ({
  month: m,
  revenue: 38000 + i * 4200 + between(-6000, 9000),
  spend: 7200 + i * 450 + between(-500, 900),
  leads: 110 + i * 9 + between(-15, 20),
}));

export interface Appointment {
  id: string;
  customer: string;
  service: string;
  address: string;
  start: string; // ISO
  durationMin: number;
  tech: string;
  status: "Confirmed" | "Pending" | "Completed";
}

const TECHS = ["Mike R.", "Jordan T.", "Alex P."];
export const appointments: Appointment[] = Array.from({ length: 18 }, (_, i) => {
  const day = Math.floor(i / 3) - 1; // yesterday .. +4 days
  const hour = [8, 11, 14][i % 3]! + between(0, 1);
  const d = new Date(NOW);
  d.setDate(d.getDate() + day);
  d.setHours(hour, 0, 0, 0); // local business hours
  return {
    id: `A-${300 + i}`,
    customer: `${pick(FIRST)} ${pick(LAST)}`,
    service: pick(["Roof inspection", "Estimate", "AC tune-up", "Install", "Follow-up"]),
    address: `${between(100, 9900)} ${pick(["Oak", "Cedar", "Main", "Ranch", "Hill Country", "Lakeline"])} ${pick(["St", "Dr", "Blvd", "Ln"])}, ${pick(CITIES)}`,
    start: d.toISOString(),
    durationMin: pick([60, 90, 120]),
    tech: pick(TECHS),
    status: day < 0 ? "Completed" : pick(["Confirmed", "Confirmed", "Pending"] as const),
  };
});

export interface Review {
  id: string;
  author: string;
  rating: number;
  platform: "Google" | "Facebook" | "Yelp";
  text: string;
  at: string;
  replied: boolean;
}

const REVIEW_TEXT = [
  "Crew showed up on time, replaced the whole roof in one day and cleaned up everything. Highly recommend.",
  "Great communication from the first call to the final walkthrough. Fair price too.",
  "AC went out in July and they had someone here the same afternoon. Lifesavers.",
  "Good work overall, scheduling took a bit longer than expected.",
  "Very professional. They helped us with the insurance claim paperwork.",
  "Took two visits to fix the leak, but they stood behind their work.",
];
export const reviews: Review[] = Array.from({ length: 12 }, (_, i) => {
  const rating = pick([5, 5, 5, 5, 4, 4, 3]);
  return {
    id: `R-${i}`,
    author: `${pick(FIRST)} ${pick(LAST)[0]}.`,
    rating,
    platform: pick(["Google", "Google", "Facebook", "Yelp"] as const),
    text: rating >= 4 ? pick(REVIEW_TEXT.slice(0, 5)) : REVIEW_TEXT[5]!,
    at: ago(i * between(600, 4000) + 30),
    replied: rand() > 0.4,
  };
});

export const websites = [
  { id: "w1", name: "Main website", url: "austinroofingpros.com", type: "Website", visitors: 6240, conversion: 4.8, speed: 94, status: "Live" },
  { id: "w2", name: "Storm damage landing page", url: "go.austinroofingpros.com/storm", type: "Landing page", visitors: 2810, conversion: 11.2, speed: 98, status: "Live" },
  { id: "w3", name: "Free inspection offer", url: "go.austinroofingpros.com/inspection", type: "Landing page", visitors: 1930, conversion: 9.4, speed: 97, status: "Live" },
  { id: "w4", name: "Financing page (draft)", url: "go.austinroofingpros.com/financing", type: "Landing page", visitors: 0, conversion: 0, speed: 0, status: "Draft" },
] as const;

export const invoices = Array.from({ length: 8 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11 - i, 1));
  return {
    id: `INV-2026-${String(48 - i).padStart(4, "0")}`,
    date: d.toISOString(),
    description: `Growth plan — ${d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}`,
    amount: 2497,
    status: i === 0 ? "Due" : "Paid",
  } as const;
});

export const clients = [
  { id: "c1", company: "Austin Roofing Pros", owner: "Tom Bradley", trade: "Roofing", plan: "Growth", mrr: 2497, leads30: 92, cpl: 58, health: 92, status: "Active" },
  { id: "c2", company: "Lone Star HVAC", owner: "Rita Gomez", trade: "HVAC", plan: "Scale", mrr: 3997, leads30: 141, cpl: 44, health: 88, status: "Active" },
  { id: "c3", company: "Hill Country Remodeling", owner: "Dean Foster", trade: "Remodeling", plan: "Starter", mrr: 1497, leads30: 31, cpl: 96, health: 61, status: "At risk" },
  { id: "c4", company: "BlueLine Plumbing", owner: "Sam Ortiz", trade: "Plumbing", plan: "Growth", mrr: 2497, leads30: 77, cpl: 39, health: 84, status: "Active" },
  { id: "c5", company: "Summit Solar & Roof", owner: "Jenna Park", trade: "Solar", plan: "Scale", mrr: 3997, leads30: 58, cpl: 112, health: 73, status: "Onboarding" },
  { id: "c6", company: "Precision Concrete", owner: "Luis Herrera", trade: "Concrete", plan: "Starter", mrr: 1497, leads30: 22, cpl: 71, health: 79, status: "Active" },
] as const;

export const notifications = [
  { id: "n1", title: "New lead from Google Ads", body: "Roof replacement — Cedar Park", at: ago(4), unread: true },
  { id: "n2", title: "Missed call", body: "(512) 448-2210 called twice", at: ago(38), unread: true },
  { id: "n3", title: "New 5★ Google review", body: "“Crew showed up on time…”", at: ago(190), unread: true },
  { id: "n4", title: "November report is ready", body: "92 leads, $58 cost per lead", at: ago(60 * 26), unread: false },
] as const;
