"use client";

import { Briefcase, Camera, LayoutGrid, List, Plus, Search, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { JobForm } from "@/components/job-form";
import { StatusBadge } from "@/components/status";
import { Badge, Button, Card, EmptyState, Input, PageHeader, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { customerOf, setStage, useStore } from "@/lib/store";
import { JOB_STAGES } from "@/lib/types";
import { money, relativeTime } from "@/lib/utils";

export default function JobsPage() {
  const s = useStore();
  const router = useRouter();
  const [view, setView] = useState<"board" | "list">("board");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const jobs = s.jobs.filter((j) => `${j.title} ${j.service} ${j.address} ${j.city} ${customerOf(s, j.customerId)?.name}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Jobs" description="Every job from first request to done. Drag a card to move it along." actions={<Button onClick={() => setAdding(true)}><Plus /> Add job</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jobs, customers, streets…" className="pl-9" />
        </div>
        <Segmented className="ml-auto" value={view} onChange={setView} options={[{ value: "board", label: <span className="flex items-center gap-1.5"><LayoutGrid className="size-3.5" /> Board</span> }, { value: "list", label: <span className="flex items-center gap-1.5"><List className="size-3.5" /> List</span> }]} />
      </div>

      {jobs.length === 0 ? (
        <Card><EmptyState icon={Briefcase} title="No jobs found" description="Add a job, or turn a lead into one from the Leads page." /></Card>
      ) : view === "board" ? (
        <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-thin">
          {JOB_STAGES.map((stage) => {
            const col = jobs.filter((j) => j.stage === stage);
            return (
              <section key={stage} aria-label={stage} className="w-72 shrink-0 rounded-[20px] bg-surface-2 p-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => setStage(e.dataTransfer.getData("id"), stage)}>
                <div className="flex items-center justify-between px-2 py-2">
                  <StatusBadge status={stage} />
                  <span className="text-xs text-muted">{col.length} · {money(col.reduce((n, j) => n + j.value, 0))}</span>
                </div>
                <div className="space-y-2">
                  {col.map((j) => (
                    <Link key={j.id} href={`/jobs/${j.id}`} draggable onDragStart={(e) => e.dataTransfer.setData("id", j.id)} className="block cursor-grab overflow-hidden rounded-2xl border bg-surface transition hover:border-fg/25 active:cursor-grabbing">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {j.photos[0] && <img src={j.photos[0].thumb ?? j.photos[0].src} loading="lazy" alt="" draggable={false} className="h-28 w-full object-cover" />}
                      <div className="p-3">
                        <p className="text-sm font-semibold">{j.title}</p>
                        <p className="mt-0.5 text-xs text-muted">{customerOf(s, j.customerId)?.name} · {j.city}</p>
                        <div className="mt-2.5 flex items-center gap-2 text-xs">
                          {j.urgent && <Badge tone="danger"><Zap className="size-3" /> In a rush</Badge>}
                          {j.photos.length > 0 && <span className="flex items-center gap-1 text-muted"><Camera className="size-3.5" /> {j.photos.length}</span>}
                          <span className="ml-auto font-semibold tabular-nums">{money(j.value)}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <thead><tr><Th>Job</Th><Th>Customer</Th><Th>Stage</Th><Th className="text-right">Value</Th><Th className="text-right">Added</Th></tr></thead>
            <tbody>
              {jobs.map((j) => (
                <Tr key={j.id}>
                  <Td><Link href={`/jobs/${j.id}`} className="font-medium hover:underline">{j.title}</Link><p className="text-xs text-muted">{j.service}</p></Td>
                  <Td>{customerOf(s, j.customerId)?.name}<p className="text-xs text-muted">{j.city}</p></Td>
                  <Td><StatusBadge status={j.stage} /></Td>
                  <Td className="text-right tabular-nums">{money(j.value)}</Td>
                  <Td className="text-right text-xs whitespace-nowrap text-muted">{relativeTime(j.createdAt)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
      {adding && <JobForm onClose={() => setAdding(false)} onSaved={(id) => router.push(`/jobs/${id}`)} />}
    </>
  );
}
