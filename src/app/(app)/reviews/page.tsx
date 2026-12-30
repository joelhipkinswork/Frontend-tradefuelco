"use client";

import { MessageSquareReply, Plus, Send, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, CardHeader, Dialog, EmptyState, Field, PageHeader, Progress, Segmented, Select, Textarea } from "@/components/ui";
import { QuickForm } from "@/components/quick-form";
import { addReview, askReview, customerOf, replyReview, sentToast, useStore } from "@/lib/store";
import { REVIEW_PLATFORMS } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";

const Stars = ({ n, className }: { n: number; className?: string }) => (
  <span className={cn("inline-flex gap-0.5", className)} aria-label={`${n} out of 5 stars`}>
    {Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={cn("size-3.5", i < n ? "fill-warning text-warning" : "text-border")} />
    ))}
  </span>
);

export default function ReviewsPage() {
  const s = useStore();
  const { reviews } = s;
  const [reply, setReply] = useState("");
  const [adding, setAdding] = useState(false);
  const [jobId, setJobId] = useState("");
  const [busy, setBusy] = useState(false);
  /** Finished jobs nobody asked about yet. */
  const ready = s.jobs.filter((j) => j.stage === "Done" && !j.reviewAsked);
  const [filter, setFilter] = useState<"all" | "unreplied">("all");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const avg = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const shown = reviews.filter((r) => filter === "all" || !r.reply);

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Your reviews in one place. Google and Facebook aren't connected yet, so add new ones here."
        actions={<><Button variant="outline" onClick={() => setAdding(true)}><Plus /> Add a review</Button><Button onClick={() => setRequestOpen(true)}><Send /> Request a review</Button></>}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6">
          <p className="text-xs font-medium text-muted">Average rating</p>
          <div className="mt-2 flex items-end gap-3">
            <p className="text-4xl font-semibold tracking-tight">{reviews.length ? avg.toFixed(1) : "None yet"}</p>
            <Stars n={Math.round(avg)} className="mb-2" />
          </div>
          <p className="mt-1 text-xs text-muted">{reviews.length} review{reviews.length === 1 ? "" : "s"}</p>
          <ul className="mt-5 space-y-2">
            {[5, 4, 3, 2, 1].map((n) => {
              const c = reviews.filter((r) => r.rating === n).length;
              return (
                <li key={n} className="flex items-center gap-3 text-xs">
                  <span className="w-3 text-muted">{n}</span>
                  <Progress value={(c / Math.max(1, reviews.length)) * 100} className="flex-1" />
                  <span className="w-5 text-right text-muted tabular-nums">{c}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Latest reviews"
            action={<Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unreplied", label: `Needs reply (${reviews.filter((r) => !r.reply).length})` }]} />}
          />
          <ul className="mt-3">
            {shown.length === 0 && <EmptyState icon={Star} title="No reviews here" />}
            {shown.map((r) => (
              <li key={r.id} className="border-t px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={r.author} size={32} />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{r.author}</p>
                    <p className="flex items-center gap-2 text-xs text-muted"><Stars n={r.rating} /> {r.platform} · {relativeTime(r.at)}</p>
                  </div>
                  {r.reply ? <Badge tone="success">Replied</Badge> : <Button size="sm" variant="outline" onClick={() => { setReplyTo(r.id); setReply("Thank you for the kind words! It was a pleasure working with you."); }}><MessageSquareReply /> Reply</Button>}
                </div>
                <p className="mt-2.5 text-sm text-fg/90">{r.text}</p>
                {r.reply && <p className="mt-2 border-l-2 pl-3 text-sm text-muted">{r.reply}</p>}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Dialog
        open={!!replyTo}
        onClose={() => setReplyTo(null)}
        title="Reply to review"
        description="Saved here. Copy it to Google or Facebook yourself until they are connected."
        footer={
          <>
            <Button variant="outline" onClick={() => setReplyTo(null)}>Cancel</Button>
            <Button disabled={!reply.trim()} onClick={async () => { if (await replyReview(replyTo!, reply.trim())) { setReplyTo(null); toast.success("Reply saved"); } }}>Save reply</Button>
          </>
        }
      >
        <Textarea aria-label="Reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={5} />
      </Dialog>

      <Dialog
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request a review"
        description="Emails the customer a short note asking for a Google review."
        footer={
          <>
            <Button variant="outline" onClick={() => setRequestOpen(false)}>Cancel</Button>
            <Button loading={busy} disabled={!jobId} onClick={async () => { setBusy(true); const r = await askReview(jobId); setBusy(false); if (r) { sentToast("Review request", r); setRequestOpen(false); setJobId(""); } }}>Send request</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Finished job" hint={ready.length ? undefined : "You have asked about every finished job. Move a job to Done to ask about it."}>
            <Select value={jobId} onChange={(e) => setJobId(e.target.value)} disabled={!ready.length}><option value="">Choose…</option>{ready.map((j) => <option key={j.id} value={j.id}>{customerOf(s, j.customerId)?.name}: {j.title}</option>)}</Select>
          </Field>
        </div>
      </Dialog>
      {adding && <QuickForm title="Add a review" description="Copy it in from Google, Facebook or Yelp." fields={[{ name: "author", label: "Who wrote it" }, { name: "platform", label: "Where", options: REVIEW_PLATFORMS }, { name: "rating", label: "Stars", options: ["5", "4", "3", "2", "1"] }, { name: "text", label: "What they wrote", type: "area" }]} onSave={(v) => addReview({ author: v.author!, platform: v.platform!, text: v.text!, rating: Number(v.rating) })} onClose={() => setAdding(false)} />}
    </>
  );
}
