"use client";

import { Check, Pencil, Plus, Share2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Sheet, Tabs, Textarea } from "@/components/ui";
import { approvePost, removePost, savePost, useStore } from "@/lib/store";
import { CHANNELS, type Channel, type Post } from "@/lib/types";
import { cn } from "@/lib/utils";

const NOT_CONNECTED = "It is on your plan, but your social accounts aren't connected yet, so it won't post by itself.";
const local = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

function PostForm({ post, onClose }: { post?: Post; onClose: () => void }) {
  const s = useStore();
  const photos = [...new Set(s.jobs.flatMap((j) => j.photos.map((p) => p.src)))];
  const [text, setText] = useState(post?.text ?? "");
  const [photo, setPhoto] = useState(post?.photo ?? null);
  const [busy, setBusy] = useState(false);
  const [channels, setChannels] = useState<Channel[]>(post?.channels ?? ["Facebook", "Instagram"]);
  const [date, setDate] = useState(() => local(post?.date ?? new Date(Date.now() + 86_400_000).toISOString()));
  async function save(status: Post["status"]) {
    if (!text.trim()) return toast.error("Write something first.");
    if (!channels.length) return toast.error("Pick at least one place to post.");
    if (channels.includes("Instagram") && !photo) return toast.error("Instagram posts need a photo.");
    if (!date) return toast.error("Pick a date and time.");
    setBusy(true);
    const saved = await savePost({ text: text.trim(), photo, channels, date: new Date(date).toISOString(), status }, post?.id);
    setBusy(false);
    if (!saved) return;
    toast.success(status === "Scheduled" ? "Scheduled" : "Saved", status === "Scheduled" ? { description: NOT_CONNECTED } : undefined);
    onClose();
  }
  return (
    <Sheet open onClose={onClose} title={post ? "Edit post" : "New post"} footer={<><Button variant="outline" disabled={busy} onClick={() => save("Needs approval")}>Save for later</Button><Button loading={busy} onClick={() => save("Scheduled")}>Schedule</Button></>}>
      <div className="space-y-5">
        <Field label="Text"><Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you finish this week?" /></Field>
        <div>
          <p className="mb-1.5 text-xs font-medium">Photo from your jobs</p>
          <div className="grid grid-cols-4 gap-2">{photos.map((p) => (
            <button key={p} aria-pressed={photo === p} aria-label="Use this photo" onClick={() => setPhoto(photo === p ? null : p)} className={cn("overflow-hidden rounded-xl ring-offset-2 ring-offset-surface", photo === p && "ring-2 ring-brand")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}</div>
        </div>
        <div><p className="mb-1.5 text-xs font-medium">Post to</p><div className="flex gap-2">{CHANNELS.map((c) => <Button key={c} size="sm" variant={channels.includes(c) ? "primary" : "outline"} aria-pressed={channels.includes(c)} onClick={() => setChannels((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}>{c}</Button>)}</div></div>
        <Field label="When"><Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
    </Sheet>
  );
}

export default function SocialPage() {
  const s = useStore();
  const [tab, setTab] = useState<"upcoming" | "posted">("upcoming");
  const [form, setForm] = useState<Post | "new" | null>(null);
  const upcoming = s.posts.filter((p) => p.status !== "Posted").sort((a, b) => a.date.localeCompare(b.date));
  const posted = s.posts.filter((p) => p.status === "Posted").sort((a, b) => b.date.localeCompare(a.date));
  const rows = tab === "upcoming" ? upcoming : posted;

  return (
    <>
      <PageHeader title="Social posts" description="Posts made from your own job photos. Nothing goes out without your OK." actions={<Button onClick={() => setForm("new")}><Plus /> New post</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "upcoming", label: "Upcoming", count: upcoming.length }, { value: "posted", label: "Posted", count: posted.length }]} />
      <div className="mt-4 max-w-4xl space-y-4">
        {rows.length === 0 && <Card><EmptyState icon={Share2} title="No posts here" description="Write one, or make one from a showcase." /></Card>}
        {rows.map((p) => {
          const d = new Date(p.date);
          return (
            <Card key={p.id} className="flex flex-col overflow-hidden sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.photo && <img src={p.photo} alt="" className="h-48 w-full object-cover sm:h-44 sm:w-56" />}
              <div className="flex min-w-0 flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2"><StatusBadge status={p.status} /><span className="text-xs text-muted">{d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span></div>
                <p className="my-3 flex-1 text-sm">{p.text}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {p.channels.map((c) => <Badge key={c}>{c}</Badge>)}
                  {p.status !== "Posted" && (
                    <div className="ml-auto flex gap-1">
                      <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => removePost(p.id)}><Trash2 /></Button>
                      <Button variant="outline" size="sm" onClick={() => setForm(p)}><Pencil /> Edit</Button>
                      {p.status === "Needs approval" && <Button size="sm" onClick={async () => { if (await approvePost(p.id)) toast.success("Approved and scheduled", { description: NOT_CONNECTED }); }}><Check /> Approve</Button>}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      {form && <PostForm key={form === "new" ? "new" : form.id} post={form === "new" ? undefined : form} onClose={() => setForm(null)} />}
    </>
  );
}
