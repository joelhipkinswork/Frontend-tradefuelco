"use client";

import { Bell, Copy, ExternalLink, Pencil, Plus, Receipt, Send, Settings2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { DocEditor, DocLines } from "@/components/doc-editor";
import { StatusBadge } from "@/components/status";
import { Button, Card, Dropdown, EmptyState, MenuItem, PageHeader, Progress, Select, Sheet, Switch, Table, Tabs, Td, Th, Tr } from "@/components/ui";
import { canManage, customerOf, isOverdue, jobOf, payInvoice, remindInvoice, removeInvoice, saveInvoice, sendInvoice, sentToast, setPayments, total, useStore } from "@/lib/store";
import { PAY_METHODS, type Invoice } from "@/lib/types";
import { cents, copyLink, money, shortDate } from "@/lib/utils";

const TABS = ["All", "Draft", "Unpaid", "Overdue", "Paid"] as const;
const show = (i: Invoice) => (isOverdue(i) ? "Overdue" : i.status);

function Invoices() {
  const s = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [settings, setSettings] = useState(false);
  const inTab = (i: Invoice, t: string) => t === "All" || show(i) === t || (t === "Unpaid" && i.status === "Sent");
  const inv = s.invoices.find((x) => x.id === params.get("id"));
  const editing = params.get("new") === "1" || (inv?.status === "Draft" && params.get("edit") === "1");
  const close = () => router.replace("/invoices");
  const open = (id: string) => router.replace(`/invoices?id=${id}`);
  const rows = s.invoices.filter((i) => inTab(i, tab));
  const sum = (xs: Invoice[]) => xs.reduce((n, i) => n + total(i), 0);
  const recent = (d: string | null) => !!d && Date.now() - new Date(d).getTime() < 30 * 86_400_000;
  const paid = sum(s.invoices.filter((i) => i.status === "Paid" && recent(i.paidAt)));
  const waiting = sum(s.invoices.filter((i) => i.status === "Sent"));
  const overdue = sum(s.invoices.filter(isOverdue));

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Bill for the work and see who has paid."
        actions={<>{canManage(s) && <Button variant="outline" onClick={() => setSettings(true)}><Settings2 /> Payment options</Button>}<Button onClick={() => router.replace("/invoices?new=1")}><Plus /> New invoice</Button></>}
      />
      <Card className="mb-6 flex flex-wrap items-end gap-x-12 gap-y-5 p-6">
        <div className="min-w-64 flex-1">
          <p className="text-xs font-medium text-muted">Collected in the last 30 days</p>
          <p className="mt-1"><span className="font-wide text-4xl font-extrabold tabular-nums">{money(paid)}</span><span className="text-muted tabular-nums"> of {money(paid + waiting)}</span></p>
          <Progress className="mt-3 h-2.5" value={paid + waiting ? (paid / (paid + waiting)) * 100 : 0} />
        </div>
        <div><p className="text-xs text-muted">Waiting to be paid</p><p className="text-2xl font-bold tabular-nums">{money(waiting)}</p></div>
        <div><p className="text-xs text-muted">Overdue</p><p className="text-2xl font-bold text-danger tabular-nums">{money(overdue)}</p></div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ value: t, label: t, count: s.invoices.filter((i) => inTab(i, t)).length }))} />
      <Card className="mt-4 overflow-hidden">
        {rows.length === 0 ? <EmptyState icon={Receipt} title="No invoices here" /> : (
          <Table>
            <thead><tr><Th>Customer</Th><Th className="hidden md:table-cell">Job</Th><Th>Status</Th><Th className="text-right">Total</Th><Th className="hidden text-right sm:table-cell">Due</Th></tr></thead>
            <tbody>
              {rows.map((i) => (
                <Tr key={i.id} className="cursor-pointer" onClick={() => open(i.id)}>
                  <Td><button className="text-left font-medium hover:underline">{customerOf(s, i.customerId)?.name}</button><p className="text-xs text-muted">{i.ref}</p></Td>
                  <Td className="hidden text-muted md:table-cell">{jobOf(s, i.jobId)?.title}</Td>
                  <Td><StatusBadge status={show(i)} /></Td>
                  <Td className="text-right font-medium tabular-nums">{cents(total(i))}</Td>
                  <Td className="hidden text-right text-xs text-muted sm:table-cell">{shortDate(i.due)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {editing && (
        <DocEditor
          key={inv?.id ?? "new"}
          kind="invoice"
          title={inv ? `Edit invoice ${inv.ref}` : "New invoice"}
          initial={inv ?? {}}
          onClose={close}
          onSave={async (d, send) => {
            const id = await saveInvoice(d, inv?.id);
            if (!id) return;
            if (send) sentToast("Invoice", await sendInvoice(id)); else toast.success("Draft saved");
            open(id);
          }}
        />
      )}

      {inv && !editing && (
        <Sheet
          open
          onClose={close}
          title={`${customerOf(s, inv.customerId)?.name}: ${cents(total(inv))}`}
          description={`${inv.ref} · due ${shortDate(inv.due)}`}
          footer={
            inv.status === "Draft" ? (
              <><Button variant="ghost" onClick={() => { void removeInvoice(inv.id); close(); }}><Trash2 /> Delete</Button><Button variant="outline" onClick={() => router.replace(`/invoices?id=${inv.id}&edit=1`)}><Pencil /> Edit</Button><Button disabled={total(inv) <= 0} onClick={async () => sentToast("Invoice", await sendInvoice(inv.id))}><Send /> Send</Button></>
            ) : inv.status === "Sent" ? (
              <><Button variant="outline" onClick={async () => { await copyLink(`/pay/${inv.token}`); toast.success("Link copied"); }}><Copy /> Copy link</Button><Link href={`/pay/${inv.token}`} target="_blank"><Button><ExternalLink /> See homeowner page</Button></Link></>
            ) : undefined
          }
        >
          <div className="space-y-5">
            <StatusBadge status={show(inv)} />
            <DocLines items={inv.items} taxPct={inv.taxPct} />
            {inv.terms && <p className="text-sm text-muted">{inv.terms}</p>}
            {inv.status === "Paid" && inv.paidAt && <div className="rounded-2xl bg-success/10 p-4 text-sm font-medium">Paid by {inv.method?.toLowerCase()} on {shortDate(inv.paidAt)}</div>}
            {inv.status === "Sent" && (
              <div className="space-y-3 rounded-2xl bg-surface-2 p-4">
                <p className="text-sm">{inv.reminders ? `${inv.reminders} reminder${inv.reminders > 1 ? "s" : ""} sent so far.` : "No reminders sent yet."}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={async () => sentToast("Reminder", await remindInvoice(inv.id))}><Bell /> Send reminder</Button>
                  <Dropdown align="start" trigger={<Button variant="outline" size="sm">Mark as paid</Button>}>
                    {PAY_METHODS.map((m) => <MenuItem key={m} onClick={async () => { if (await payInvoice(inv.id, m)) toast.success("Marked as paid. Reminders stop now."); }}>{m}</MenuItem>)}
                  </Dropdown>
                </div>
              </div>
            )}
            <Link href={`/jobs/${inv.jobId}`} className="inline-block text-sm font-medium text-brand-text hover:underline">Open the job</Link>
          </div>
        </Sheet>
      )}

      <Sheet open={settings} onClose={() => setSettings(false)} title="Payment options" description="What homeowners see on the payment page.">
        <div className="divide-y">
          <div className="rounded-2xl bg-brand-soft p-4 text-sm"><p className="font-semibold">Stripe isn&apos;t connected yet</p><p className="mt-1">Homeowners can see and check the invoice online, but they can't pay there until it is.</p></div>
          {([["card", "Cards", "Credit and debit cards"], ["bank", "Bank transfer (ACH)", "Cheaper for bigger jobs"], ["reminders", "Automatic reminders", "One email a week on overdue invoices until they are paid. Starts once email is set up."]] as const).map(([k, t, d]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-4"><div><p className="text-sm font-medium">{t}</p><p className="text-xs text-muted">{d}</p></div><Switch checked={s.payments[k]} onChange={(v) => setPayments({ [k]: v })} label={t} /></div>
          ))}
          <div className="py-4"><p className="mb-2 text-sm font-medium">Who pays the card fee?</p><Select aria-label="Who pays the card fee" value={s.payments.feePaidBy} onChange={(e) => setPayments({ feePaidBy: e.target.value as "business" | "customer" })}><option value="business">You do</option><option value="customer">The homeowner</option></Select><p className="mt-2 text-xs text-muted">Rules on passing card fees to customers differ by state. Check yours first.</p></div>
        </div>
      </Sheet>
    </>
  );
}

export default function InvoicesPage() {
  return <Suspense><Invoices /></Suspense>;
}
