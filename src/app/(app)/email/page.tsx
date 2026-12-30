"use client";

import { Mail, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status";
import { Button, Card, EmptyState, Field, Input, PageHeader, Sheet, Table, Td, Textarea, Th, Tr } from "@/components/ui";
import { saveEmail, sendEmail, useStore } from "@/lib/store";
import type { EmailCampaign } from "@/lib/types";
import { shortDate } from "@/lib/utils";

const ideas = (business: string) => [
  { label: "Seasonal reminder", subject: "Booking spring work", body: `Hi {first name},\n\nWe are filling our spring calendar for outdoor work. Reply to this email if you would like a quote.\n\n${business}` },
  { label: "Check in", subject: "How is everything holding up?", body: `Hi {first name},\n\nIt has been a while since we worked at your place. If anything needs a second look, reply and tell me.\n\n${business}` },
  { label: "Slow week", subject: "We have an opening next week", body: `Hi {first name},\n\nA spot opened up next week. If there is a job you have been putting off, reply and I will hold it for you.\n\n${business}` },
];

function Composer({ email, onClose }: { email?: EmailCampaign; onClose: () => void }) {
  const s = useStore();
  const reachable = s.customers.filter((c) => c.email && !c.unsubscribed);
  const [subject, setSubject] = useState(email?.subject ?? "");
  const [body, setBody] = useState(email?.body ?? "");
  const [to, setTo] = useState<string[]>(() => (email?.customerIds ?? []).filter((id) => email?.status === "Sent" || reachable.some((c) => c.id === id)));
  const [busy, setBusy] = useState(false);
  const first = reachable.find((c) => to.includes(c.id));
  async function save(send: boolean) {
    if (!subject.trim() || !body.trim()) return toast.error("Add a subject and a message.");
    if (send && !to.length) return toast.error("Pick at least one customer.");
    setBusy(true);
    const id = await saveEmail({ subject: subject.trim(), body, customerIds: to }, email?.id);
    const people = `${to.length} customer${to.length === 1 ? "" : "s"}`;
    const result = id && send ? await sendEmail(id) : null;
    setBusy(false);
    if (!id) return;
    if (result?.emailed) toast.success(`Sending to ${people}`);
    else if (result) toast.success(`Marked as sent to ${people}`, { description: "This is the sample business, so nothing really goes out." });
    else if (!send) toast.success("Draft saved");
    onClose();
  }
  const sent = email?.status === "Sent";
  return (
    <Sheet open wide onClose={onClose} title={sent ? "Sent email" : email ? "Edit email" : "New email"} footer={sent ? undefined : <><Button variant="outline" disabled={busy} onClick={() => save(false)}>Save draft</Button><Button loading={busy} onClick={() => save(true)}>Send to {to.length}</Button></>}>
      <fieldset disabled={sent} className="space-y-5">
        {!sent && <div><p className="mb-1.5 text-xs font-medium">Start from an idea</p><div className="flex flex-wrap gap-2">{ideas(s.company.name).map((i) => <Button key={i.label} type="button" size="sm" variant="outline" onClick={() => { setSubject(i.subject); setBody(i.body); }}>{i.label}</Button>)}</div></div>}
        <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label="Message" hint="{first name} is replaced for each customer. Your address and an unsubscribe link are added at the end."><Textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <div>
          <div className="mb-1.5 flex justify-between text-xs"><span className="font-medium">Customers</span>{!sent && <button type="button" className="font-medium text-brand-text hover:underline" onClick={() => setTo(to.length === reachable.length ? [] : reachable.map((c) => c.id))}>{to.length === reachable.length ? "Clear" : "Select all"}</button>}</div>
          <ul className="max-h-52 divide-y overflow-y-auto rounded-2xl border">
            {reachable.map((c) => <li key={c.id}><label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm"><input type="checkbox" className="accent-[var(--brand)]" checked={to.includes(c.id)} onChange={() => setTo((x) => (x.includes(c.id) ? x.filter((y) => y !== c.id) : [...x, c.id]))} /><span className="flex-1">{c.name}</span><span className="truncate text-xs text-muted">{c.email}</span></label></li>)}
          </ul>
        </div>
        {first && body && <div><p className="mb-1.5 text-xs font-medium">Preview for {first.name}</p><div className="rounded-2xl bg-surface-2 p-5 text-sm"><p className="mb-3 font-semibold">{subject}</p><p className="whitespace-pre-wrap">{body.replaceAll("{first name}", first.name.split(" ")[0]!)}</p></div></div>}
      </fieldset>
    </Sheet>
  );
}

export default function EmailPage() {
  const s = useStore();
  const [open, setOpen] = useState<EmailCampaign | "new" | null>(null);
  /** Jobs added within 60 days after the email went out, from people who got it. */
  const jobsFrom = (e: EmailCampaign) => { const at = e.sentAt ? new Date(e.sentAt).getTime() : 0; return at ? s.jobs.filter((j) => e.customerIds.includes(j.customerId) && new Date(j.createdAt).getTime() > at && new Date(j.createdAt).getTime() < at + 60 * 86_400_000).length : 0; };
  return (
    <>
      <PageHeader title="Email" description="Win repeat work from people who already know you." actions={<Button onClick={() => setOpen("new")}><Plus /> New email</Button>} />
      <Card className="overflow-hidden">
        {s.emails.length === 0 ? <EmptyState icon={Mail} title="No emails yet" /> : (
          <Table>
            <thead><tr><Th>Subject</Th><Th>Status</Th><Th className="text-right">Customers</Th><Th className="text-right">Jobs within 60 days</Th><Th className="hidden text-right sm:table-cell">Date</Th></tr></thead>
            <tbody>{s.emails.map((e) => (
              <Tr key={e.id} className="cursor-pointer" onClick={() => setOpen(e)}><Td><button className="text-left font-medium hover:underline">{e.subject}</button></Td><Td><StatusBadge status={e.status} /></Td><Td className="text-right tabular-nums">{e.customerIds.length}</Td><Td className="text-right tabular-nums">{e.sentAt ? jobsFrom(e) : "Not sent"}</Td><Td className="hidden text-right text-xs text-muted sm:table-cell">{shortDate(e.sentAt ?? e.createdAt)}</Td></Tr>
            ))}</tbody>
          </Table>
        )}
      </Card>
      {open && <Composer key={open === "new" ? "new" : open.id} email={open === "new" ? undefined : open} onClose={() => setOpen(null)} />}
    </>
  );
}
