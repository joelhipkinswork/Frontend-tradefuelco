"use client";

import { ArrowLeft, Briefcase, FileText, Mail, MapPin, MessageSquare, Pencil, Phone, Plus, Receipt, Users } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { CustomerForm } from "@/components/customer-form";
import { JobForm } from "@/components/job-form";
import { StatusBadge } from "@/components/status";
import { Avatar, Button, Card, CardHeader, EmptyState } from "@/components/ui";
import { customerOf, openThread, total, useStore } from "@/lib/store";
import { cents, money, shortDate } from "@/lib/utils";

export default function CustomerPage() {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  const router = useRouter();
  const [panel, setPanel] = useState<"edit" | "job" | null>(null);
  const c = customerOf(s, id);
  if (!c) return <Card><EmptyState icon={Users} title="This customer doesn't exist" action={<Link href="/customers" className="text-sm font-medium text-brand-text hover:underline">Back to customers</Link>} /></Card>;

  const jobs = s.jobs.filter((j) => j.customerId === id);
  const invoices = s.invoices.filter((i) => i.customerId === id);
  const sum = (st: string) => invoices.filter((i) => i.status === st).reduce((n, i) => n + total(i), 0);
  const events = [
    ...jobs.map((j) => ({ at: j.createdAt, icon: Briefcase, text: `Job added: ${j.title}`, href: `/jobs/${j.id}` })),
    ...s.quotes.filter((q) => q.customerId === id).flatMap((q) => [
      ...(q.sentAt ? [{ at: q.sentAt, icon: FileText, text: `Quote sent for ${cents(total(q))}`, href: `/quotes?id=${q.id}` }] : []),
      ...(q.signedAt ? [{ at: q.signedAt, icon: FileText, text: `Quote accepted and signed by ${q.signedName}`, href: `/quotes?id=${q.id}` }] : []),
    ]),
    ...invoices.flatMap((i) => [
      ...(i.sentAt ? [{ at: i.sentAt, icon: Receipt, text: `Invoice sent for ${cents(total(i))}`, href: `/invoices?id=${i.id}` }] : []),
      ...(i.paidAt ? [{ at: i.paidAt, icon: Receipt, text: `Paid ${cents(total(i))} by ${i.method?.toLowerCase()}`, href: `/invoices?id=${i.id}` }] : []),
    ]),
    ...s.threads.filter((t) => t.customerId === id).flatMap((t) => t.messages.slice(-1).map((m) => ({ at: m.at, icon: MessageSquare, text: `Last message: ${m.text}`, href: `/inbox?id=${t.id}` }))),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <Link href="/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> Customers</Link>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={c.name} size={60} />
        <div className="min-w-0 flex-1"><h1 className="text-3xl font-extrabold tracking-tight">{c.name}</h1><p className="text-sm text-muted">Customer since {shortDate(c.createdAt)}</p></div>
        <div className="flex gap-2"><Button variant="outline" onClick={() => setPanel("edit")}><Pencil /> Edit</Button><Button onClick={() => setPanel("job")}><Plus /> Add job</Button></div>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 space-y-4">
          <Card className="space-y-3 p-5 text-sm">
            <a href={`tel:${c.phone}`} className="flex items-center gap-3 hover:underline"><Phone className="size-4 text-muted" /> {c.phone || "No phone"}</a>
            <a href={`mailto:${c.email}`} className="flex items-center gap-3 truncate hover:underline"><Mail className="size-4 shrink-0 text-muted" /> {c.email || "No email"}</a>
            <p className="flex items-center gap-3"><MapPin className="size-4 shrink-0 text-muted" /> {[c.address, c.city].filter(Boolean).join(", ") || "No address"}</p>
            {c.unsubscribed && <p className="text-xs text-muted">Unsubscribed from marketing email. Quotes and invoices still go out.</p>}
            {c.notes && <p className="rounded-xl bg-surface-2 px-3 py-2">{c.notes}</p>}
            <Button variant="secondary" className="w-full" onClick={async () => { const t = await openThread(c.id); if (t) router.push(`/inbox?id=${t}`); }}><MessageSquare /> Send a text</Button>
          </Card>
          <Card className="grid grid-cols-2 divide-x p-5">
            <div><p className="text-xs text-muted">Paid so far</p><p className="text-xl font-bold tabular-nums">{money(sum("Paid"))}</p></div>
            <div className="pl-5"><p className="text-xs text-muted">Owes you</p><p className="text-xl font-bold tabular-nums">{money(sum("Sent"))}</p></div>
          </Card>
        </div>
        <div className="min-w-0 space-y-4 xl:col-span-2">
          <Card className="pb-2">
            <CardHeader title="Jobs" className="pb-3" />
            {jobs.length === 0 && <p className="px-5 pb-4 text-sm text-muted">No jobs yet.</p>}
            {jobs.map((j) => (
              <Link key={j.id} href={`/jobs/${j.id}`} className="flex items-center gap-4 border-t px-5 py-3 hover:bg-surface-2/60">
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{j.title}</p><p className="text-xs text-muted">{j.service} · {shortDate(j.createdAt)}</p></div>
                <StatusBadge status={j.stage} /><span className="w-16 text-right text-sm font-medium tabular-nums">{money(j.value)}</span>
              </Link>
            ))}
          </Card>
          <Card className="pb-2">
            <CardHeader title="History" className="pb-3" />
            {events.length === 0 && <p className="px-5 pb-4 text-sm text-muted">Quotes, payments and messages will show up here.</p>}
            {events.map((e, i) => (
              <Link key={i} href={e.href} className="flex items-center gap-3 border-t px-5 py-3 text-sm hover:bg-surface-2/60"><e.icon className="size-4 shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate">{e.text}</span><span className="text-xs whitespace-nowrap text-muted">{shortDate(e.at)}</span></Link>
            ))}
          </Card>
        </div>
      </div>
      {panel === "edit" && <CustomerForm customer={c} onClose={() => setPanel(null)} />}
      {panel === "job" && <JobForm customerId={c.id} onClose={() => setPanel(null)} onSaved={(j) => router.push(`/jobs/${j}`)} />}
    </>
  );
}
