"use client";

import { MessageSquareReply, Send, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, CardHeader, Dialog, Field, Input, PageHeader, Progress, Segmented, Textarea } from "@/components/ui";
import { reviews as seed } from "@/lib/mock";
import { cn, relativeTime } from "@/lib/utils";

const Stars = ({ n, className }: { n: number; className?: string }) => (
  <span className={cn("inline-flex gap-0.5", className)} aria-label={`${n} out of 5 stars`}>
    {Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={cn("size-3.5", i < n ? "fill-warning text-warning" : "text-border")} />
    ))}
  </span>
);

export default function ReviewsPage() {
  const [reviews, setReviews] = useState(seed);
  const [filter, setFilter] = useState<"all" | "unreplied">("all");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const shown = reviews.filter((r) => filter === "all" || !r.replied);

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Google, Facebook and Yelp reviews in one feed."
        actions={<Button onClick={() => setRequestOpen(true)}><Send /> Request a review</Button>}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6">
          <p className="text-xs font-medium text-muted">Average rating</p>
          <div className="mt-2 flex items-end gap-3">
            <p className="text-4xl font-semibold tracking-tight">{avg.toFixed(1)}</p>
            <Stars n={Math.round(avg)} className="mb-2" />
          </div>
          <p className="mt-1 text-xs text-muted">{reviews.length} reviews · last 90 days</p>
          <ul className="mt-5 space-y-2">
            {[5, 4, 3, 2, 1].map((n) => {
              const c = reviews.filter((r) => r.rating === n).length;
              return (
                <li key={n} className="flex items-center gap-3 text-xs">
                  <span className="w-3 text-muted">{n}</span>
                  <Progress value={(c / reviews.length) * 100} className="flex-1" />
                  <span className="w-5 text-right text-muted tabular-nums">{c}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Latest reviews"
            action={<Segmented value={filter} onChange={setFilter} options={[{ value: "all", label: "All" }, { value: "unreplied", label: `Needs reply (${reviews.filter((r) => !r.replied).length})` }]} />}
          />
          <ul className="mt-3">
            {shown.map((r) => (
              <li key={r.id} className="border-t px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={r.author} size={32} />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{r.author}</p>
                    <p className="flex items-center gap-2 text-xs text-muted"><Stars n={r.rating} /> {r.platform} · {relativeTime(r.at)}</p>
                  </div>
                  {r.replied ? <Badge tone="success">Replied</Badge> : <Button size="sm" variant="outline" onClick={() => setReplyTo(r.id)}><MessageSquareReply /> Reply</Button>}
                </div>
                <p className="mt-2.5 text-sm text-fg/90">{r.text}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Dialog
        open={!!replyTo}
        onClose={() => setReplyTo(null)}
        title="Reply to review"
        description="Your reply is posted publicly under your business name."
        footer={
          <>
            <Button variant="outline" onClick={() => setReplyTo(null)}>Cancel</Button>
            <Button onClick={() => { setReviews((rs) => rs.map((r) => (r.id === replyTo ? { ...r, replied: true } : r))); setReplyTo(null); toast.success("Reply posted"); }}>Post reply</Button>
          </>
        }
      >
        <Textarea defaultValue="Thank you so much for the kind words! It was a pleasure working with you." rows={5} />
      </Dialog>

      <Dialog
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request a review"
        description="We'll text your customer a short link to your Google profile."
        footer={
          <>
            <Button variant="outline" onClick={() => setRequestOpen(false)}>Cancel</Button>
            <Button onClick={() => { setRequestOpen(false); toast.success("Review request sent"); }}>Send request</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Customer name"><Input /></Field>
          <Field label="Mobile number"><Input type="tel" /></Field>
        </div>
      </Dialog>
    </>
  );
}
