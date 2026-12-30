"use client";

import { Images, Plus, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status";
import { Button, Card, Dropdown, EmptyState, Field, Input, MenuItem, PageHeader, Segmented, Sheet, Tabs, Textarea } from "@/components/ui";
import { draftShowcase, editShowcase, jobOf, publishShowcase, removeShowcase, savePost, useStore } from "@/lib/store";
import type { Photo } from "@/lib/types";

function Showcases() {
  const s = useStore();
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [tab, setTab] = useState<"showcases" | "photos">("showcases");
  const [tag, setTag] = useState<"All" | Photo["tag"]>("All");
  const item = s.showcases.find((x) => x.id === id);
  const job = item && jobOf(s, item.jobId);
  const photos = s.jobs.flatMap((j) => j.photos.map((p) => ({ ...p, job: j })));
  const ready = s.jobs.filter((j) => j.photos.length && !s.showcases.some((x) => x.jobId === j.id));
  const close = () => router.replace("/showcases");

  return (
    <>
      <PageHeader
        title="Photos and showcases"
        description="Turn finished jobs into pages that show homeowners your work."
        actions={
          <Dropdown trigger={<Button disabled={!ready.length}><Plus /> New showcase</Button>} className="w-64">
            {ready.map((j) => <MenuItem key={j.id} onClick={async () => { const n = await draftShowcase(j.id); if (n) router.replace(`/showcases?id=${n}`); }}>{j.title}, {j.city}</MenuItem>)}
          </Dropdown>
        }
      />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "showcases", label: "Showcases", count: s.showcases.length }, { value: "photos", label: "All photos", count: photos.length }]} />

      {tab === "showcases" ? (
        s.showcases.length === 0 ? <Card className="mt-4"><EmptyState icon={Images} title="No showcases yet" description="Add photos to a job, then make a showcase from it." /></Card> : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {s.showcases.map((x) => {
              const j = jobOf(s, x.jobId);
              const cover = j?.photos.find((p) => p.tag === "After") ?? j?.photos[0];
              return (
                <button key={x.id} onClick={() => router.replace(`/showcases?id=${x.id}`)} className="text-left">
                  <Card className="h-full overflow-hidden transition hover:border-fg/25">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {cover && <img src={cover.src} alt="" className="aspect-3/2 w-full object-cover" />}
                    <div className="p-5"><StatusBadge status={x.status} /><p className="mt-3 font-semibold">{x.title}</p><p className="mt-1 line-clamp-2 text-sm text-muted">{x.text}</p></div>
                  </Card>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <>
          <Segmented className="my-4" value={tag} onChange={setTag} options={(["All", "Before", "Progress", "After"] as const).map((t) => ({ value: t, label: t }))} />
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {photos.filter((p) => tag === "All" || p.tag === tag).map((p) => (
              <li key={p.id}><Link href={`/jobs/${p.job.id}`} className="group relative block overflow-hidden rounded-[20px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb ?? p.src} loading="lazy" alt={`${p.tag}: ${p.job.title}`} className="aspect-square w-full object-cover" />
                <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-[#15181d] px-3 py-1 text-xs font-medium text-white">{p.tag}: {p.job.title}</span>
              </Link></li>
            ))}
          </ul>
        </>
      )}

      <Sheet
        open={!!item}
        wide
        onClose={close}
        title="Showcase"
        description="This is how it would read on your website."
        footer={item && (
          <>
            <Button variant="ghost" onClick={() => { void removeShowcase(item.id); close(); }}>Delete</Button>
            <Button variant="outline" onClick={async () => { const ok = await savePost({ text: `${item.title}. ${item.text}`, photo: (job?.photos.find((p) => p.tag === "After") ?? job?.photos[0])?.src ?? null, channels: ["Facebook", "Instagram"], date: new Date(Date.now() + 86_400_000).toISOString(), status: "Needs approval" }); if (ok) router.push("/social"); }}><Share2 /> Make a post</Button>
            <Button onClick={async () => { const live = item.status === "Published"; if (await publishShowcase(item.id, !live)) toast.success(live ? "Moved back to draft" : "Marked as published", live ? undefined : { description: "Your website isn't connected yet, so it only shows here for now." }); }}>{item.status === "Published" ? "Unpublish" : "Publish"}</Button>
          </>
        )}
      >
        {item && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2">
              {job?.photos.map((p) => (
                <figure key={p.id} className="relative overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={p.tag} className="aspect-4/3 w-full object-cover" /><figcaption className="absolute bottom-2 left-2 rounded-full bg-[#15181d] px-2.5 py-1 text-xs text-white">{p.tag}</figcaption>
                </figure>
              ))}
            </div>
            <Field label="Title"><Input value={item.title} onChange={(e) => editShowcase(item.id, { title: e.target.value })} /></Field>
            <Field label="About the job" hint="Say what the problem was, what you did and how long it took. Changes save as you type."><Textarea rows={6} value={item.text} onChange={(e) => editShowcase(item.id, { text: e.target.value })} /></Field>
            {job && <p className="text-sm text-muted">{job.service} in {job.city}. The street address is never shown.</p>}
          </div>
        )}
      </Sheet>
    </>
  );
}

export default function ShowcasesPage() {
  return <Suspense><Showcases /></Suspense>;
}
