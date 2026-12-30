"use client";

import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Field, Input, Select, Sheet, Textarea } from "@/components/ui";
import { addJob, addPriceItem, draftItems, jobOf, subtotal, total, uid, useStore, type DocInput } from "@/lib/store";
import type { LineItem } from "@/lib/types";
import { cents } from "@/lib/utils";

const blank = (): LineItem => ({ id: uid(), description: "", qty: 1, price: 0 });

/** Shared editor for quotes and invoices. Mount it with a key so it starts fresh for each document. */
export function DocEditor({
  kind,
  initial,
  title,
  onClose,
  onSave,
}: {
  kind: "quote" | "invoice";
  initial: Partial<DocInput> & { due?: string };
  title: string;
  onClose: () => void;
  onSave: (d: DocInput & { due?: string }, send: boolean) => Promise<unknown>;
}) {
  const s = useStore();
  const [customerId, setCustomer] = useState(initial.customerId ?? "");
  const [jobId, setJob] = useState(initial.jobId ?? "");
  const [items, setItems] = useState<LineItem[]>(initial.items?.length ? initial.items : [blank()]);
  const [taxPct, setTax] = useState(initial.taxPct ?? 0);
  const [terms, setTerms] = useState(initial.terms ?? "");
  const [due, setDue] = useState(() => (initial.due ?? new Date(Date.now() + 14 * 86_400_000).toISOString()).slice(0, 10));
  const [busy, setBusy] = useState<"draft" | "send" | null>(null);
  const jobs = s.jobs.filter((j) => j.customerId === customerId);
  const change = (id: string, c: Partial<LineItem>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...c } : x)));

  function draft() {
    const job = jobOf(s, jobId);
    if (!job) return toast.error("Pick a job first so I know what the work is.");
    setItems(draftItems(job.service, 0, job.title));
    toast("Filled in from your price list. Check the quantities.");
  }

  async function save(send: boolean) {
    const rows = items.filter((i) => i.description.trim());
    if (!customerId) return toast.error("Pick a customer.");
    if (!rows.length) return toast.error("Add at least one line with a description.");
    if (send && total({ items: rows, taxPct }) <= 0) return toast.error("The total is $0. Add a price before sending.");
    setBusy(send ? "send" : "draft");
    const job = jobId || (await addJob({ customerId, title: rows[0]!.description, service: s.company.services[0] ?? "", value: subtotal({ items: rows }) }));
    if (job) await onSave({ customerId, jobId: job, items: rows, taxPct, terms, ...(kind === "invoice" ? { due: new Date(`${due}T23:59:00`).toISOString() } : {}) }, send);
    setBusy(null);
  }

  return (
    <Sheet
      open
      wide
      onClose={onClose}
      title={title}
      description="Nothing goes to the customer until you press send."
      footer={
        <>
          <Button variant="outline" loading={busy === "draft"} disabled={!!busy} onClick={() => save(false)}>Save draft</Button>
          <Button loading={busy === "send"} disabled={!!busy} onClick={() => save(true)}>Save and send</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer">
            <Select value={customerId} onChange={(e) => { setCustomer(e.target.value); setJob(""); }}>
              <option value="">Choose…</option>
              {s.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Job">
            <Select value={jobId} onChange={(e) => setJob(e.target.value)} disabled={!customerId}>
              <option value="">New job</option>
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
            </Select>
          </Field>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium text-fg/80">Work and prices</p>
            <Button variant="ghost" size="sm" onClick={draft}><Sparkles /> Draft from price list</Button>
          </div>
          <ul className="space-y-2">
            {items.map((i) => (
              <li key={i.id} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_64px_104px_88px_36px] sm:items-center sm:border-0 sm:p-0">
                <Input aria-label="Description" className="col-span-2 sm:col-span-1" value={i.description} onChange={(e) => change(i.id, { description: e.target.value })} placeholder="What you will do" />
                <div className="flex gap-2 sm:contents">
                  <Input aria-label="Quantity" type="number" min={0} step="any" value={i.qty} onChange={(e) => change(i.id, { qty: Math.max(0, Number(e.target.value)) })} />
                  <Input aria-label="Price each" type="number" min={0} step="0.01" value={i.price} onChange={(e) => change(i.id, { price: Math.max(0, Number(e.target.value)) })} />
                </div>
                <div className="flex items-center justify-end gap-1 sm:contents">
                  <span className="text-right text-sm font-medium tabular-nums">{cents(i.qty * i.price)}</span>
                  <Button variant="ghost" size="icon" aria-label="Remove line" onClick={() => setItems((xs) => (xs.length > 1 ? xs.filter((x) => x.id !== i.id) : [blank()]))}><Trash2 /></Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setItems((xs) => [...xs, blank()])}><Plus /> Add line</Button>
            <Select
              aria-label="Add from price list"
              className="h-8 w-56 text-xs"
              value=""
              onChange={(e) => {
                const p = s.priceList.find((x) => x.id === e.target.value);
                if (p) setItems((xs) => [...xs.filter((x) => x.description || x.price), { id: uid(), description: p.description, qty: 1, price: p.price }]);
              }}
            >
              <option value="">Add from price list…</option>
              {s.priceList.map((p) => <option key={p.id} value={p.id}>{p.description} ({cents(p.price)} a {p.unit})</option>)}
            </Select>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const fresh = items.filter((i) => i.description.trim() && i.price > 0 && !s.priceList.some((p) => p.description === i.description));
                fresh.forEach((i) => void addPriceItem({ service: jobOf(s, jobId)?.service ?? "Other", description: i.description, price: i.price, unit: "job" }));
                toast(fresh.length ? `Saved ${fresh.length} line${fresh.length > 1 ? "s" : ""} to your price list` : "These lines are already in your price list");
              }}
            >
              Save lines to price list
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Sales tax (%)"><Input type="number" min={0} max={20} step="0.001" value={taxPct} onChange={(e) => setTax(Math.max(0, Number(e.target.value)))} /></Field>
          {kind === "invoice" && <Field label="Due date"><Input type="date" value={due} onChange={(e) => e.target.value && setDue(e.target.value)} /></Field>}
        </div>
        <Field label="Terms" hint="Leave empty to use your usual wording."><Textarea value={terms} onChange={(e) => setTerms(e.target.value)} /></Field>
        <div className="flex items-center justify-between rounded-2xl bg-brand px-5 py-4 text-brand-fg">
          <span className="font-semibold">Total</span>
          <span className="font-wide text-2xl font-extrabold tabular-nums">{cents(total({ items, taxPct }))}</span>
        </div>
      </div>
    </Sheet>
  );
}

/** Read-only lines and total, used in side panels and on the homeowner pages. */
export function DocLines({ items, taxPct }: { items: LineItem[]; taxPct: number }) {
  const sub = subtotal({ items });
  return (
    <div className="text-sm">
      <ul>
        {items.map((i) => (
          <li key={i.id} className="flex justify-between gap-4 border-b py-3">
            <div>
              <p className="font-medium">{i.description}</p>
              {i.qty !== 1 && <p className="text-xs text-muted">{i.qty} × {cents(i.price)}</p>}
            </div>
            <span className="tabular-nums">{cents(i.qty * i.price)}</span>
          </li>
        ))}
      </ul>
      {taxPct > 0 && <p className="flex justify-between pt-3 text-muted"><span>Sales tax ({taxPct}%)</span><span className="tabular-nums">{cents(total({ items, taxPct }) - sub)}</span></p>}
      <p className="flex justify-between pt-3 text-base font-bold"><span>Total</span><span className="tabular-nums">{cents(total({ items, taxPct }))}</span></p>
    </div>
  );
}
