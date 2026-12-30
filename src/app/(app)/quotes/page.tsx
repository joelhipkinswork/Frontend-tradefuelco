"use client";

import { Copy, ExternalLink, FileText, Pencil, Plus, Receipt, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { DocEditor, DocLines } from "@/components/doc-editor";
import { StatusBadge } from "@/components/status";
import { Button, Card, EmptyState, PageHeader, Sheet, Table, Tabs, Td, Th, Tr } from "@/components/ui";
import { customerOf, jobOf, quoteToInvoice, removeQuote, saveQuote, sendQuote, sentToast, total, useStore } from "@/lib/store";
import { cents, copyLink, shortDate } from "@/lib/utils";

const TABS = ["All", "Draft", "Waiting", "Accepted", "Declined"] as const;

function Quotes() {
  const s = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const inTab = (st: string, t: string) => t === "All" || st === t || (t === "Waiting" && (st === "Sent" || st === "Viewed"));
  const q = s.quotes.find((x) => x.id === params.get("id"));
  const creating = params.get("new") === "1";
  const editing = creating || (q?.status === "Draft" && params.get("edit") === "1");
  const close = () => router.replace("/quotes");
  const open = (id: string) => router.replace(`/quotes?id=${id}`);
  const customer = q && customerOf(s, q.customerId);
  const rows = s.quotes.filter((x) => inTab(x.status, tab));

  return (
    <>
      <PageHeader title="Quotes" description="Send a clean quote. The homeowner accepts it on their phone with a typed signature." actions={<Button onClick={() => router.replace("/quotes?new=1")}><Plus /> New quote</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ value: t, label: t, count: s.quotes.filter((x) => inTab(x.status, t)).length }))} />
      <Card className="mt-4 overflow-hidden">
        {rows.length === 0 ? <EmptyState icon={FileText} title="No quotes here" /> : (
          <Table>
            <thead><tr><Th>Customer</Th><Th className="hidden md:table-cell">Job</Th><Th>Status</Th><Th className="text-right">Total</Th><Th className="hidden text-right sm:table-cell">Created</Th></tr></thead>
            <tbody>
              {rows.map((x) => (
                <Tr key={x.id} className="cursor-pointer" onClick={() => open(x.id)}>
                  <Td><button className="text-left font-medium hover:underline">{customerOf(s, x.customerId)?.name}</button><p className="text-xs text-muted">{x.ref}</p></Td>
                  <Td className="hidden text-muted md:table-cell">{jobOf(s, x.jobId)?.title}</Td>
                  <Td><StatusBadge status={x.status} /></Td>
                  <Td className="text-right font-medium tabular-nums">{cents(total(x))}</Td>
                  <Td className="hidden text-right text-xs text-muted sm:table-cell">{shortDate(x.createdAt)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {editing && (
        <DocEditor
          key={q?.id ?? "new"}
          kind="quote"
          title={q ? `Edit quote ${q.ref}` : "New quote"}
          initial={q ?? { customerId: params.get("customer") ?? "" }}
          onClose={close}
          onSave={async (d, send) => {
            const id = await saveQuote(d, q?.id);
            if (!id) return;
            if (send) sentToast("Quote", await sendQuote(id)); else toast.success("Draft saved");
            open(id);
          }}
        />
      )}

      {q && !editing && (
        <Sheet
          open
          onClose={close}
          title={`${customer?.name}: ${cents(total(q))}`}
          description={`${q.ref} · ${jobOf(s, q.jobId)?.title ?? ""}`}
          footer={
            q.status === "Draft" ? (
              <><Button variant="ghost" onClick={() => { void removeQuote(q.id); close(); }}><Trash2 /> Delete</Button><Button variant="outline" onClick={() => router.replace(`/quotes?id=${q.id}&edit=1`)}><Pencil /> Edit</Button><Button disabled={total(q) <= 0} onClick={async () => sentToast("Quote", await sendQuote(q.id))}><Send /> Send</Button></>
            ) : q.status === "Accepted" ? (
              <Button onClick={async () => { const i = await quoteToInvoice(q.id); if (i) router.push(`/invoices?id=${i}`); }}><Receipt /> {s.invoices.some((i) => i.quoteId === q.id) ? "Open invoice" : "Turn into invoice"}</Button>
            ) : (
              <><Button variant="outline" onClick={async () => { await copyLink(`/q/${q.token}`); toast.success("Link copied"); }}><Copy /> Copy link</Button><Link href={`/q/${q.token}`} target="_blank"><Button><ExternalLink /> See homeowner page</Button></Link></>
            )
          }
        >
          <div className="space-y-5">
            <StatusBadge status={q.status} />
            <DocLines items={q.items} taxPct={q.taxPct} />
            {q.terms && <p className="text-sm text-muted">{q.terms}</p>}
            {q.signedAt && <div className="rounded-2xl bg-success/10 p-4 text-sm"><p className="font-semibold">Signed by {q.signedName}</p><p className="text-muted">{new Date(q.signedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p></div>}
            <p className="text-sm text-muted">{q.status === "Draft" ? "The customer can't see this yet." : q.status === "Sent" ? "Sent. They haven't opened it yet." : q.status === "Viewed" ? "They opened it but haven't answered. A quick call helps." : q.status === "Declined" ? "They said no. You can send a new quote from the job." : "Accepted. The job is marked as approved."}</p>
            <Link href={`/jobs/${q.jobId}`} className="inline-block text-sm font-medium text-brand-text hover:underline">Open the job</Link>
          </div>
        </Sheet>
      )}
    </>
  );
}

export default function QuotesPage() {
  return <Suspense><Quotes /></Suspense>;
}
