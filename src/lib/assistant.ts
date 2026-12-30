// The assistant's preview brain: plain keyword matching over the business's data.
// Swap runCommand for a call to an AI service later; the chat screen stays the same.
import { addJob, customerOf, draftItems, isOverdue, saveInvoice, savePost, saveQuote, total, type State } from "./store";
import type { Customer } from "./types";
import { money } from "./utils";

export interface Reply { text: string; links?: { label: string; href: string }[] }

export const EXAMPLES = ["Quote for Tony for 2 bedrooms $1,300", "Who owes me money?", "What's on my schedule?", "Invoice Greg $2,600 for second half of porch", "Draft a social post"];

const FAILED: Reply = { text: "That didn't save, so nothing was made. Please try again." };
const HELP = "I can draft quotes and invoices, add jobs, tell you who owes you, show your schedule and new leads, and draft a social post. Try one of the examples.";

function findCustomer(text: string, s: State): Customer[] {
  const words: string[] = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const full = s.customers.filter((c) => text.toLowerCase().includes(c.name.toLowerCase()));
  return full.length ? full : s.customers.filter((c) => c.name.toLowerCase().split(" ").some((n) => words.includes(n)));
}

/** "$1,300" wins; otherwise a bare number of 50 or more, so "2 bedrooms" isn't a price. */
function findAmount(text: string) {
  const m = text.match(/\$\s?(\d[\d,]*(?:\.\d{1,2})?)/) ?? [...text.matchAll(/\b(\d[\d,]*(?:\.\d{1,2})?)\b/g)].filter((x) => Number(x[1]!.replace(/,/g, "")) >= 50).at(-1);
  return m ? { raw: m[0], value: Number(m[1]!.replace(/,/g, "")) } : null;
}

export async function runCommand(text: string, s: State): Promise<Reply> {
  const fallback = s.company.services[0] ?? "";
  const t = text.toLowerCase();

  if (/\b(owes?|unpaid|overdue|outstanding)\b/.test(t)) {
    const open = s.invoices.filter((i) => i.status === "Sent");
    if (!open.length) return { text: "Nobody owes you right now. Every sent invoice is paid." };
    const sum = open.reduce((n, i) => n + total(i), 0);
    return {
      text: `You are waiting on ${money(sum)} from ${open.length} invoice${open.length > 1 ? "s" : ""}.`,
      links: open.map((i) => ({ label: `${customerOf(s, i.customerId)?.name}: ${money(total(i))}${isOverdue(i) ? " (overdue)" : ""}`, href: `/invoices?id=${i.id}` })),
    };
  }

  const kind = /\b(invoice|bill)\b/.test(t) ? "invoice" : /\b(quote|estimate)\b/.test(t) ? "quote" : /\b(add|new|create)\b.*\bjob\b/.test(t) ? "job" : null;
  if (kind) {
    const found = findCustomer(text, s);
    if (!found.length) return { text: `Who is the ${kind} for? I couldn't find that name in your customers.`, links: [{ label: "Open customers", href: "/customers" }] };
    if (found.length > 1) return { text: `Which one do you mean: ${found.map((c) => c.name).join(" or ")}? Say the full name.` };
    const c = found[0]!;
    const amount = findAmount(text);
    let work = text;
    if (amount) work = work.replace(amount.raw, "");
    for (const n of [c.name, ...c.name.split(" ")]) work = work.replace(new RegExp(`\\b${n}(?:'s)?\\b`, "gi"), "");
    work = work.replace(/\b(please|create|make|draft|send|add|new|an?|quote|estimate|invoice|bill|job|for|to)\b/gi, " ").replace(/[.,!?]/g, " ").replace(/\s+/g, " ").trim();
    const title = work ? work[0]!.toUpperCase() + work.slice(1) : "";

    if (kind === "job") {
      const id = await addJob({ customerId: c.id, title: title || "New job", service: fallback, value: amount?.value ?? 0 });
      if (!id) return FAILED;
      return { text: `Added a job for ${c.name}.`, links: [{ label: "Open the job", href: `/jobs/${id}` }] };
    }
    const openJob = s.jobs.find((j) => j.customerId === c.id && !["Done", "Lost"].includes(j.stage)) ?? s.jobs.find((j) => j.customerId === c.id);
    const jobId = openJob?.id ?? (await addJob({ customerId: c.id, title: title || "New job", service: fallback, value: amount?.value ?? 0 }));
    if (!jobId) return FAILED;
    const items = amount || !openJob ? draftItems("", amount?.value ?? 0, title || openJob?.title || "Work") : draftItems(openJob.service, 0, title || openJob.title);
    const doc = { customerId: c.id, jobId, items, taxPct: 0, terms: "" };
    const id = await (kind === "quote" ? saveQuote(doc) : saveInvoice(doc));
    if (!id) return FAILED;
    const how = amount ? "" : " I used your price list, so check the quantities.";
    return { text: `Drafted ${kind === "invoice" ? "an" : "a"} ${kind} for ${c.name}: ${money(total(doc))}.${how} Nothing is sent until you say so.`, links: [{ label: `Check the ${kind}`, href: `/${kind}s?id=${id}` }] };
  }

  if (/\b(schedule|calendar|appointments?|today|tomorrow)\b/.test(t)) {
    const next = s.appointments.filter((a) => new Date(a.start).getTime() > Date.now()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 4);
    if (!next.length) return { text: "Nothing is booked yet." };
    return { text: "Here is what's next:", links: next.map((a) => ({ label: `${new Date(a.start).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })}: ${a.service}, ${a.customer}`, href: "/appointments" })) };
  }
  if (/\bleads?\b/.test(t)) {
    const fresh = s.leads.filter((l) => l.status === "New");
    return { text: `You have ${fresh.length} new lead${fresh.length === 1 ? "" : "s"}.`, links: fresh.slice(0, 4).map((l) => ({ label: `${l.name}: ${l.service}, ${l.city}`, href: `/leads?id=${l.id}` })) };
  }
  if (/\b(post|social|facebook|instagram)\b/.test(t)) {
    const job = s.jobs.find((j) => j.photos.some((p) => p.tag === "After")) ?? s.jobs.find((j) => j.photos.length);
    if (!job) return { text: "Add a photo to a job first, then I can draft a post from it.", links: [{ label: "Open jobs", href: "/jobs" }] };
    const photo = job.photos.find((p) => p.tag === "After") ?? job.photos[0];
    const saved = await savePost({ text: `${job.title} in ${job.city}, finished. Need ${job.service.toLowerCase()}? Send us a message for a quote.`, photo: photo?.src ?? null, channels: ["Facebook", "Instagram"], date: new Date(Date.now() + 86_400_000).toISOString(), status: "Needs approval" });
    if (!saved) return FAILED;
    return { text: `Drafted a post about ${job.title.toLowerCase()}. It waits for your OK.`, links: [{ label: "Check the post", href: "/social" }] };
  }
  return { text: HELP };
}
