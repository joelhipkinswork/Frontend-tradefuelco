"use client";

// One business's data, from crm-service. GET /crm/workspace loads everything the
// dashboard shows; every change is a function here that calls the API and loads it
// again, so side effects (a sent quote moving its job) always come from the server.
// Functions that create something resolve to its id, or null after showing the error.

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { api, ApiError, API_URL, companyStore } from "./api";
import {
  subtotal, total, type AiSettings, type Appointment, type CompanyInfo, type Customer, type EmailCampaign, type Invoice, type Job, type JobStage, type Lead, type LeadStatus,
  type LineItem, type NotifySettings, type PayMethod, type PaymentSettings, type Photo, type Post, type PriceItem, type Quote, type SendResult, type Showcase, type Thread, type Workspace,
} from "./types";

export { subtotal, total };
export type State = Workspace;
export type Status = "loading" | "ready" | "none" | "error";

export const uid = () => Math.random().toString(36).slice(2, 10);
const DAY = 86_400_000;
export const isOverdue = (i: Invoice) => i.status === "Sent" && new Date(i.due).getTime() < Date.now();
export const customerOf = (s: State, id: string) => s.customers.find((c) => c.id === id);
export const jobOf = (s: State, id: string) => s.jobs.find((j) => j.id === id);
export const canManage = (s: State) => s.role === "Owner" || s.role === "Manager";

/* ── Loading ─────────────────────────────────────────────── */

let state: State | null = null;
let status: Status = "loading";
/** Goes up with every local change, so a slower, older answer never overwrites a newer screen. */
let version = 0;
let loadId = 0;
/** What the server last sent, to skip redrawing charts when a refresh brings nothing new. */
let last = "";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Uploaded photos live on the API's address; the sample ones ship with this app. */
const photoIn = (src: string) => (src.startsWith("/files/") ? `${API_URL}${src}` : src);
const photoOut = (src?: string | null) => src?.replace(API_URL, "") ?? null;

export async function load(): Promise<void> {
  const seen = version, id = ++loadId;
  try {
    const next = await api<Workspace>("/crm/workspace");
    if (id !== loadId || seen !== version) return;
    const now = JSON.stringify([version, next]);
    if (state && now === last) return;
    last = now;
    for (const j of next.jobs) for (const p of j.photos) { p.src = photoIn(p.src); p.thumb = p.thumb && photoIn(p.thumb); }
    for (const p of next.posts) p.photo = p.photo && photoIn(p.photo);
    state = next;
    status = "ready";
  } catch (e) {
    if (id !== loadId) return;
    const missing = e instanceof ApiError && e.status === 404;
    if (missing && companyStore.get()) {
      companyStore.set(null); // the business we last looked at is gone, or no longer ours
      return load();
    }
    if (missing) { state = null; status = "none"; }
    else if (!state) status = "error"; // with data on screen, keep showing it and try again later
  }
  emit();
}

export function openCompany(id: string | null) {
  companyStore.set(id);
  version++;
  clear();
  return load();
}
/** Forget everything, e.g. on sign-out, so the next person never sees it. */
export function clear() {
  loadId++;
  state = null;
  status = "loading";
  emit();
}

/** Keeps the screen current: a homeowner signing or paying shows up within seconds. */
export function startSync() {
  const tick = () => { if (document.visibilityState === "visible") void load(); };
  const timer = setInterval(tick, 15_000);
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("focus", tick);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", tick);
    window.removeEventListener("focus", tick);
  };
}

export const getState = () => {
  if (!state) throw new Error("The workspace isn't loaded yet"); // (app)/layout only renders screens once it is
  return state;
};
export const useStore = () => useSyncExternalStore(subscribe, getState, getState);
export const useStatus = () => useSyncExternalStore(subscribe, () => status, () => "loading" as Status);

/* ── Changing ────────────────────────────────────────────── */

type Method = "POST" | "PATCH" | "PUT" | "DELETE";
const send = <T>(method: Method, path: string, body?: unknown) =>
  api<T>(`/crm/${path}`, { method, ...(body !== undefined && { body: body instanceof FormData ? body : JSON.stringify(body) }) });

/** Runs a change, then loads the result. On an error it says why and puts the screen back. */
async function change<T>(method: Method, path: string, body?: unknown): Promise<T | null> {
  version++;
  try {
    const result = await send<T>(method, path, body);
    await load();
    return result;
  } catch (e) {
    toast.error((e as Error).message);
    await load();
    return null;
  }
}
const make = async (path: string, body?: unknown) => (await change<{ id: string }>("POST", path, body))?.id ?? null;

/** Shows a change straight away, before the server answers. */
function show(fn: (s: State) => Partial<State>) {
  if (!state) return;
  version++;
  state = { ...state, ...fn(state) };
  emit();
}
type Lists = { [K in keyof State as State[K] extends { id: string }[] ? K : never]: State[K] };
const showItem = <K extends keyof Lists>(list: K, id: string, c: Partial<Lists[K][number]>) =>
  show((s) => ({ [list]: (s[list] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...c } : x)) }) as Partial<State>);

/** For fields that save as you type: waits for a pause, then saves the latest text once. */
const timers = new Map<string, ReturnType<typeof setTimeout>>();
function soon(key: string, fn: () => void) {
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => { timers.delete(key); fn(); }, 600));
}

const cents2 = (n: number) => Math.round(n * 100) / 100;

/** Says exactly what happened: emailed, or only marked as sent and why. */
export function sentToast(what: "Quote" | "Invoice" | "Reminder" | "Review request", r: SendResult | null) {
  if (!r) return;
  if (r.emailed) return void toast.success(`${what} emailed`);
  const counted = r.reason === "sample" || what === "Quote" || what === "Invoice";
  const why = {
    "no-email": "This customer has no email address. Copy the link and text it to them.",
    "not-set-up": "Email isn't set up yet, so nothing went out. Copy the link and send it yourself.",
    sample: "This is the sample business, so nothing really goes out.",
    failed: "The email didn't go through. Copy the link and send it yourself.",
  }[r.reason ?? "failed"];
  if (counted) toast.success(`${what} marked as sent`, { description: why });
  else toast.warning(`${what} not sent`, { description: why });
}

/* ── Business ── */
export const updateCompany = (c: Partial<Pick<CompanyInfo, "name" | "trade" | "phone" | "email" | "website" | "address" | "serviceArea" | "hours" | "services">>) => change("PATCH", "company", c);
export function setAi(c: Partial<AiSettings>) {
  show((s) => ({ ai: { ...s.ai, ...c } }));
  soon("ai", () => void change("PATCH", "company", { ai: getState().ai }));
}
export function setPayments(c: Partial<PaymentSettings>) {
  show((s) => ({ payments: { ...s.payments, ...c } }));
  soon("payments", () => void change("PATCH", "company", { payments: getState().payments }));
}
export function setNotify(c: Partial<NotifySettings>) {
  show((s) => ({ notify: { ...s.notify, ...c } }));
  soon("notify", () => void change("PATCH", "company", { notify: getState().notify }));
}
export const resetSample = () => change("POST", "sample/reset");
export const invite = (email: string, role: string) => change<SendResult & { link: string }>("POST", "members", { email, role });
export const setMemberRole = (id: string, role: string) => change("PATCH", `members/${id}`, { role });
export const removeMember = (id: string) => change("DELETE", `members/${id}`);
export const askTradeFuel = (text: string) => make("requests", { text });

/* ── Trade Fuel team ── */
export const setPlan = (c: { plan?: string; status?: string }) => change("PATCH", "company/plan", c);
export const addBill = (b: { description: string; amount: number }) => make("bills", { ...b, amount: cents2(b.amount) });
export const setBill = (id: string, st: string) => change("PATCH", `bills/${id}`, { status: st });
export const setRequest = (id: string, st: string) => change("PATCH", `requests/${id}`, { status: st });
export const saveCampaign = (c: object, id?: string) => (id ? change("PATCH", `campaigns/${id}`, c) : make("campaigns", c));
export const saveAdStat = (campaignId: string, day: object) => change("PUT", `campaigns/${campaignId}/stats`, day);
export const saveSite = (site: object, id?: string) => (id ? change("PUT", `sites/${id}`, site) : make("sites", site));

/* ── Leads, customers, jobs ── */
export function setLeadStatus(ids: string[], st: LeadStatus) {
  show((s) => ({ leads: s.leads.map((l) => (ids.includes(l.id) ? { ...l, status: st } : l)) }));
  return change("PATCH", "leads/status", { ids, status: st });
}
export const addLead = (l: Pick<Lead, "name" | "phone" | "email" | "city" | "service" | "source" | "value" | "message">) => make("leads", { ...l, value: cents2(l.value) });
export const addLeadNote = (id: string, text: string) => make(`leads/${id}/notes`, { text });
export const leadToJob = (id: string) => make(`leads/${id}/job`);

export type CustomerInput = Pick<Customer, "name" | "phone" | "email" | "address" | "city" | "notes">;
export const addCustomer = (c: CustomerInput) => make("customers", c);
export const updateCustomer = async (id: string, c: CustomerInput) => (await change<{ id: string }>("PATCH", `customers/${id}`, c))?.id ?? null;
/** Adds the rows whose phone or email isn't already there. */
export const importCustomers = async (rows: CustomerInput[]) => (await change<{ added: number }>("POST", "customers/import", { rows }))?.added ?? null;

export const addJob = (j: Pick<Job, "customerId" | "title" | "service" | "value"> & { urgent?: boolean; address?: string }) =>
  make("jobs", { ...j, title: j.title.slice(0, 200), service: j.service.slice(0, 200), value: cents2(j.value) });
export function setStage(id: string, stage: JobStage) {
  if (!state?.jobs.some((j) => j.id === id && j.stage !== stage)) return;
  showItem("jobs", id, { stage });
  return change("PATCH", `jobs/${id}`, { stage });
}
export const addNote = (jobId: string, text: string) => make(`jobs/${jobId}/notes`, { text });
export function addPhotos(jobId: string, photos: Blob[]) {
  const form = new FormData();
  photos.forEach((p, i) => form.append("photos", p, `photo-${i}.jpg`));
  return change<{ added: number }>("POST", `jobs/${jobId}/photos`, form);
}
export const tagPhoto = (id: string, tag: Photo["tag"]) => change("PATCH", `photos/${id}`, { tag });
export const removePhoto = (id: string) => change("DELETE", `photos/${id}`);
export const askReview = (jobId: string) => change<SendResult>("POST", `jobs/${jobId}/review-request`);

/* ── Quotes and invoices ── */
export type DocInput = Pick<Quote, "customerId" | "jobId" | "items" | "taxPct" | "terms">;

/** Line items from the price list for a service, or one line with the job's value. */
export function draftItems(service: string, value: number, title = service): LineItem[] {
  const rows = getState().priceList.filter((p) => p.service === service);
  return rows.length && !value
    ? rows.map((p) => ({ id: uid(), description: p.description, qty: 1, price: p.price }))
    : [{ id: uid(), description: title || "Work", qty: 1, price: value }];
}
export const saveQuote = async (d: DocInput, id?: string) => (id ? ((await change<{ id: string }>("PUT", `quotes/${id}`, d))?.id ?? null) : make("quotes", d));
export const removeQuote = (id: string) => change("DELETE", `quotes/${id}`);
export const sendQuote = (id: string) => change<SendResult>("POST", `quotes/${id}/send`);
export const quoteToInvoice = (id: string) => make(`quotes/${id}/invoice`);

export const saveInvoice = async (d: DocInput & { due?: string }, id?: string) => (id ? ((await change<{ id: string }>("PUT", `invoices/${id}`, d))?.id ?? null) : make("invoices", d));
export const removeInvoice = (id: string) => change("DELETE", `invoices/${id}`);
export const sendInvoice = (id: string) => change<SendResult>("POST", `invoices/${id}/send`);
export const remindInvoice = (id: string) => change<SendResult>("POST", `invoices/${id}/remind`);
export const payInvoice = (id: string, method: PayMethod) => change("POST", `invoices/${id}/paid`, { method });

/* ── Messages, calendar, marketing ── */
export const sendMessage = (threadId: string, text: string) => make(`threads/${threadId}/messages`, { text });
export const openThread = (customerId: string) => make("threads", { customerId });
export function updateThread(id: string, c: Partial<Pick<Thread, "unread" | "spam" | "autoReply">>) {
  showItem("threads", id, c);
  return change("PATCH", `threads/${id}`, c);
}
export const threadToCustomer = (id: string) => make(`threads/${id}/customer`);
export const addAppointment = (a: Pick<Appointment, "service" | "start" | "durationMin" | "tech"> & { customerId: string }) => make("appointments", a);
export const confirmAppointment = (id: string) => change("PATCH", `appointments/${id}`, { status: "Confirmed" });
export const removeAppointment = (id: string) => change("DELETE", `appointments/${id}`);
export function savePost(p: Omit<Post, "id">, id?: string) {
  const body = { text: p.text, channels: p.channels, date: p.date, status: p.status, photo: photoOut(p.photo) };
  return id ? change("PATCH", `posts/${id}`, body) : make("posts", body);
}
export const approvePost = (id: string) => change("PATCH", `posts/${id}`, { status: "Scheduled" });
export const removePost = (id: string) => change("DELETE", `posts/${id}`);
export const draftShowcase = (jobId: string) => make("showcases", { jobId });
/** Title and text save as you type. */
export function editShowcase(id: string, c: Partial<Pick<Showcase, "title" | "text">>) {
  showItem("showcases", id, c);
  soon(`showcase-${id}`, () => {
    const now = getState().showcases.find((x) => x.id === id);
    if (now) void change("PATCH", `showcases/${id}`, { title: now.title, text: now.text });
  });
}
export const publishShowcase = (id: string, live: boolean) => change("PATCH", `showcases/${id}`, { status: live ? "Published" : "Draft" });
export const removeShowcase = (id: string) => { clearTimeout(timers.get(`showcase-${id}`)); return change("DELETE", `showcases/${id}`); };
export const saveEmail = async (e: Pick<EmailCampaign, "subject" | "body" | "customerIds">, id?: string) =>
  id ? ((await change<{ id: string }>("PUT", `emails/${id}`, e))?.id ?? null) : make("emails", e);
export const sendEmail = (id: string) => change<SendResult>("POST", `emails/${id}/send`);
export const addPriceItem = (p: Omit<PriceItem, "id">) => make("price-list", p);
export const removePriceItem = (id: string) => change("DELETE", `price-list/${id}`);
export const addReview = (r: { author: string; rating: number; platform: string; text: string }) => make("reviews", r);
export const replyReview = (id: string, reply: string) => change("PATCH", `reviews/${id}`, { reply });

/* ── To-dos and notifications: worked out from the data, never stored ── */

export interface Todo { id: string; kind: "Quote" | "Invoice" | "Message" | "Post" | "Review" | "Job"; title: string; href: string; urgent?: boolean }

export function todos(s: State): Todo[] {
  const name = (id: string) => customerOf(s, id)?.name ?? "customer";
  return [
    ...s.invoices.filter(isOverdue).map((i): Todo => ({ id: i.id, kind: "Invoice", title: `${name(i.customerId)}'s invoice is overdue. Send a reminder?`, href: `/invoices?id=${i.id}`, urgent: true })),
    ...s.threads.filter((t) => t.unread && !t.spam).map((t): Todo => ({ id: t.id, kind: "Message", title: `${t.name} is waiting for a reply`, href: `/inbox?id=${t.id}`, urgent: !t.autoReply })),
    ...s.quotes.filter((q) => q.status === "Accepted" && !s.invoices.some((i) => i.jobId === q.jobId)).map((q): Todo => ({ id: `${q.id}-inv`, kind: "Invoice", title: `${name(q.customerId)} accepted the quote. Create the invoice?`, href: `/quotes?id=${q.id}` })),
    ...s.quotes.filter((q) => q.status === "Draft").map((q): Todo => ({ id: q.id, kind: "Quote", title: `Check and send ${name(q.customerId)}'s quote`, href: `/quotes?id=${q.id}` })),
    ...s.invoices.filter((i) => i.status === "Draft").map((i): Todo => ({ id: i.id, kind: "Invoice", title: `Check and send ${name(i.customerId)}'s invoice`, href: `/invoices?id=${i.id}` })),
    ...s.jobs.filter((j) => j.stage === "Request").map((j): Todo => ({ id: j.id, kind: "Job", title: `New request from ${name(j.customerId)}: ${j.title}`, href: `/jobs/${j.id}` })),
    ...s.posts.filter((p) => p.status === "Needs approval").map((p): Todo => ({ id: p.id, kind: "Post", title: "A social post needs your OK", href: "/social" })),
    ...s.jobs.filter((j) => j.stage === "Done" && !j.reviewAsked).map((j): Todo => ({ id: `${j.id}-rev`, kind: "Review", title: `Ask ${name(j.customerId)} for a review`, href: `/jobs/${j.id}` })),
  ];
}

export interface Notice { id: string; title: string; body: string; at: string; href: string }

/** What happened in the last two weeks, newest first. */
export function notices(s: State): Notice[] {
  const name = (id: string) => customerOf(s, id)?.name ?? "A customer";
  const all: Notice[] = [
    ...s.leads.map((l) => ({ id: l.id, title: `New lead from ${l.source}`, body: [l.name, l.service, l.city].filter(Boolean).join(", "), at: l.createdAt, href: `/leads?id=${l.id}` })),
    ...s.calls.filter((c) => c.outcome !== "Answered").map((c) => ({ id: c.id, title: c.outcome === "Missed" ? "Missed call" : "New voicemail", body: `${c.caller}, ${c.phone}`, at: c.at, href: "/calls" })),
    ...s.quotes.filter((q) => q.signedAt).map((q) => ({ id: q.id, title: "Quote accepted", body: `${name(q.customerId)} signed ${q.ref}`, at: q.signedAt!, href: `/quotes?id=${q.id}` })),
    ...s.invoices.filter((i) => i.paidAt).map((i) => ({ id: i.id, title: "Invoice paid", body: `${name(i.customerId)}, ${i.ref}`, at: i.paidAt!, href: `/invoices?id=${i.id}` })),
    ...s.reviews.map((r) => ({ id: r.id, title: `New ${r.rating}★ ${r.platform} review`, body: r.text, at: r.at, href: "/reviews" })),
  ];
  return all.filter((n) => Date.now() - new Date(n.at).getTime() < 14 * DAY).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
}
