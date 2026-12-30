"use client";

import { ArrowLeft, CalendarPlus, Camera, ExternalLink, FileText, MapPin, MessageSquare, Phone, Receipt, Star, Trash2, Wand2, Zap } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppointmentForm } from "@/components/appointment-form";
import { StatusBadge } from "@/components/status";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Input, Select } from "@/components/ui";
import { addNote, addPhotos, askReview, customerOf, draftItems, draftShowcase, isOverdue, jobOf, openThread, removePhoto, saveInvoice, saveQuote, sentToast, setStage, tagPhoto, total, useStore } from "@/lib/store";
import { JOB_STAGES, PHOTO_TAGS, type JobStage, type PhotoTag } from "@/lib/types";
import { cents, money, readPhoto, relativeTime } from "@/lib/utils";

export default function JobPage() {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [booking, setBooking] = useState(false);
  const job = jobOf(s, id);
  const customer = job && customerOf(s, job.customerId);

  if (!job || !customer) return <Card><EmptyState icon={FileText} title="This job doesn't exist" action={<Link href="/jobs" className="text-sm font-medium text-brand-text hover:underline">Back to jobs</Link>} /></Card>;

  const docs = [
    ...s.quotes.filter((q) => q.jobId === id).map((q) => ({ id: q.id, ref: q.ref, kind: "Quote", href: `/quotes?id=${q.id}`, amount: total(q), status: q.status as string, at: q.createdAt })),
    ...s.invoices.filter((i) => i.jobId === id).map((i) => ({ id: i.id, ref: i.ref, kind: "Invoice", href: `/invoices?id=${i.id}`, amount: total(i), status: isOverdue(i) ? "Overdue" : i.status, at: i.createdAt })),
  ];
  const newDoc = async (kind: "quote" | "invoice") => {
    const doc = { customerId: customer.id, jobId: job.id, items: draftItems(job.service, job.value, job.title), taxPct: 0, terms: "" };
    const docId = await (kind === "quote" ? saveQuote(doc) : saveInvoice(doc));
    if (docId) router.push(`/${kind}s?id=${docId}&edit=1`);
  };
  const address = [job.address, job.city].filter(Boolean).join(", ");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    try {
      if (files.length > 10) toast("Adding the first 10. Pick the rest after this.");
      const photos = await Promise.all([...files].slice(0, 10).map((f) => readPhoto(f)));
      const done = await addPhotos(job!.id, photos);
      if (done) toast.success(`${done.added} photo${done.added > 1 ? "s" : ""} added`);
    } catch {
      toast.error("That photo couldn't be read. Try a JPG or PNG.");
    }
    if (file.current) file.current.value = "";
  }

  return (
    <>
      <Link href="/jobs" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> Jobs</Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2"><StatusBadge status={job.stage} />{job.urgent && <Badge tone="danger"><Zap className="size-3" /> In a rush</Badge>}<span className="text-xs text-muted">From {job.source}, {relativeTime(job.createdAt)}</span></div>
          <h1 className="text-3xl font-extrabold tracking-tight">{job.title}</h1>
          {address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><MapPin className="size-4" /> {address}</a>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Select aria-label="Stage" className="w-40 rounded-full" value={job.stage} onChange={(e) => setStage(job.id, e.target.value as JobStage)}>{JOB_STAGES.map((x) => <option key={x}>{x}</option>)}</Select>
          <Button variant="outline" onClick={() => setBooking(true)}><CalendarPlus /> Schedule</Button>
          <Button onClick={() => newDoc("quote")}><FileText /> New quote</Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 space-y-4 xl:col-span-2">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Photos</h3>
              <Button variant="outline" size="sm" onClick={() => file.current?.click()}><Camera /> Add photos</Button>
              <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
            </div>
            {job.photos.length === 0 ? (
              <button onClick={() => file.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed py-12 text-sm text-muted hover:border-fg/30 hover:text-fg"><Camera className="size-5" /> Add a before photo</button>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {job.photos.map((p) => (
                  <li key={p.id} className="group relative overflow-hidden rounded-2xl">
                    <a href={p.src} target="_blank" rel="noreferrer" aria-label={`Open ${p.tag.toLowerCase()} photo full size`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.thumb ?? p.src} alt={`${p.tag} photo`} loading="lazy" className="aspect-4/3 w-full object-cover" />
                    </a>
                    <select aria-label="Photo type" value={p.tag} onChange={(e) => tagPhoto(p.id, e.target.value as PhotoTag)} className="absolute bottom-2 left-2 rounded-full bg-[#15181d] px-2.5 py-1 text-xs font-medium text-white">
                      {PHOTO_TAGS.map((x) => <option key={x}>{x}</option>)}
                    </select>
                    <button aria-label="Remove photo" onClick={() => removePhoto(p.id)} className="absolute top-2 right-2 rounded-full bg-[#15181d]/80 p-1.5 text-white"><Trash2 className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 text-sm font-semibold">Notes</h3>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const input = e.currentTarget.elements.namedItem("note") as HTMLInputElement; if (input.value.trim()) addNote(job.id, input.value.trim()); input.value = ""; }}>
              <Input name="note" aria-label="Note" placeholder="Colors, access, what you agreed…" />
              <Button type="submit" variant="outline">Add</Button>
            </form>
            <ul className="mt-2 divide-y">
              {job.notes.map((n) => <li key={n.id} className="flex justify-between gap-4 py-3 text-sm"><span>{n.text}</span><span className="shrink-0 text-xs text-muted">{relativeTime(n.at)}</span></li>)}
            </ul>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <Link href={`/customers/${customer.id}`} className="flex items-center gap-3">
              <Avatar name={customer.name} size={44} />
              <div className="min-w-0"><p className="font-semibold hover:underline">{customer.name}</p><p className="text-sm text-muted">{customer.phone}</p></div>
            </Link>
            {customer.notes && <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-sm">{customer.notes}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={`tel:${customer.phone}`}><Button variant="secondary" className="w-full"><Phone /> Call</Button></a>
              <Button variant="secondary" onClick={async () => { const t = await openThread(customer.id); if (t) router.push(`/inbox?id=${t}`); }}><MessageSquare /> Text</Button>
            </div>
          </Card>

          <Card className="pb-2">
            <CardHeader title="Quotes and invoices" className="pb-3" action={<Button variant="ghost" size="sm" onClick={() => newDoc("invoice")}><Receipt /> New invoice</Button>} />
            {docs.length === 0 && <p className="px-5 pb-4 text-sm text-muted">Nothing yet. The job is estimated at {money(job.value)}.</p>}
            {docs.map((d) => (
              <Link key={d.id} href={d.href} className="flex items-center justify-between border-t px-5 py-3 hover:bg-surface-2/60">
                <div><p className="text-xs text-muted">{d.kind} {d.ref}</p><p className="text-lg font-bold tabular-nums">{cents(d.amount)}</p></div>
                <StatusBadge status={d.status} />
              </Link>
            ))}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold">When the job is done</h3>
            <div className="mt-3 space-y-2">
              <Button variant="outline" className="w-full" disabled={job.reviewAsked || job.stage !== "Done"} onClick={async () => sentToast("Review request", await askReview(job.id))}><Star /> {job.reviewAsked ? "Review requested" : "Ask for a review"}</Button>
              <Button variant="outline" className="w-full" disabled={!job.photos.length} onClick={async () => { const x = await draftShowcase(job.id); if (x) router.push(`/showcases?id=${x}`); }}><Wand2 /> Make a showcase</Button>
            </div>
            {job.stage !== "Done" && <p className="mt-2 text-xs text-muted">Move the job to Done to ask for a review.</p>}
            {s.showcases.some((x) => x.jobId === job.id && x.status === "Published") && <Link href="/showcases" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-text hover:underline"><ExternalLink className="size-3.5" /> Published as a showcase</Link>}
          </Card>
        </div>
      </div>
      {booking && <AppointmentForm customerId={customer.id} onClose={() => setBooking(false)} />}
    </>
  );
}
