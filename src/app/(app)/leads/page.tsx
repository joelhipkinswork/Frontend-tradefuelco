"use client";

import { Download, Filter, Inbox, LayoutGrid, List, Mail, MessageSquare, Phone, Plus, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { LeadStatusBadge } from "@/components/status";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Segmented, Select, Sheet, Table, Tabs, Td, Th, Textarea, Tr } from "@/components/ui";
import { addLead, addLeadNote, leadToJob, setLeadStatus, useStore } from "@/lib/store";
import { LEAD_STATUSES, SOURCES, type Lead, type LeadStatus } from "@/lib/types";
import { cn, money, relativeTime } from "@/lib/utils";

type View = "table" | "board";

function LeadsInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { leads, company } = useStore();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [view, setView] = useState<View>("table");
  const [tab, setTab] = useState<"all" | LeadStatus>("all");
  const [q, setQ] = useState("");
  const [source, setSource] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const openId = params.get("id");
  const creating = params.get("new") === "1";
  const open = leads.find((l) => l.id === openId) ?? null;

  useEffect(() => setSelected(new Set()), [tab, q, source]);
  useEffect(() => setNote(""), [openId]);

  const filtered = useMemo(
    () =>
      leads.filter(
        (l) =>
          (tab === "all" || l.status === tab) &&
          (!source || l.source === source) &&
          (!q || `${l.name} ${l.phone} ${l.email} ${l.service} ${l.city}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [leads, tab, q, source],
  );

  const setStatus = async (ids: string[], status: LeadStatus) => {
    if (await setLeadStatus(ids, status)) toast.success(`${ids.length} lead${ids.length > 1 ? "s" : ""} moved to ${status}`);
  };
  const close = () => router.replace("/leads");
  const allChecked = filtered.length > 0 && filtered.every((l) => selected.has(l.id));

  function exportCsv() {
    const rows = [["ID", "Name", "Phone", "Email", "City", "Service", "Source", "Status", "Value", "Created"], ...filtered.map((l) => [l.ref, l.name, l.phone, l.email, l.city, l.service, l.source, l.status, l.value, l.createdAt])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "leads.csv" });
    a.click();
  }

  return (
    <>
      <PageHeader
        title="Leads"
        description="Every form fill, call and message from your campaigns."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download /> Export
            </Button>
            <Button onClick={() => router.replace("/leads?new=1")}>
              <Plus /> Add lead
            </Button>
          </>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[{ value: "all" as const, label: "All", count: leads.length }, ...LEAD_STATUSES.map((s) => ({ value: s, label: s, count: leads.filter((l) => l.status === s).length }))]}
      />

      <div className="my-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, city…" className="pl-9" />
        </div>
        <div className="relative">
          <Filter className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
          <Select value={source} onChange={(e) => setSource(e.target.value)} className="w-44 pl-9">
            <option value="">All sources</option>
            {SOURCES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </div>
        {selected.size > 0 && (
          <div className="flex items-center gap-2 rounded-lg border bg-surface px-2 py-1">
            <span className="px-1 text-xs font-medium">{selected.size} selected</span>
            <Select className="h-7 w-36 text-xs" value="" onChange={(e) => e.target.value && (setStatus([...selected], e.target.value as LeadStatus), setSelected(new Set()))}>
              <option value="">Move to…</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
        )}
        <Segmented
          className="ml-auto"
          value={view}
          onChange={setView}
          options={[
            { value: "table", label: <span className="flex items-center gap-1.5"><List className="size-3.5" /> Table</span> },
            { value: "board", label: <span className="flex items-center gap-1.5"><LayoutGrid className="size-3.5" /> Board</span> },
          ]}
        />
      </div>

      {view === "table" ? (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState icon={Inbox} title="No leads match" description="Try another search or clear the filters." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th className="w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allChecked}
                      onChange={() => setSelected(allChecked ? new Set() : new Set(filtered.map((l) => l.id)))}
                      className="accent-[var(--brand)]"
                    />
                  </Th>
                  <Th>Lead</Th>
                  <Th>Service</Th>
                  <Th className="hidden md:table-cell">Source</Th>
                  <Th>Status</Th>
                  <Th className="hidden text-right lg:table-cell">Est. value</Th>
                  <Th className="text-right">Received</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <Tr key={l.id} className={cn("cursor-pointer", selected.has(l.id) && "bg-brand/5")} onClick={() => router.replace(`/leads?id=${l.id}`)}>
                    <Td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${l.name}`}
                        checked={selected.has(l.id)}
                        onChange={() =>
                          setSelected((s) => {
                            const n = new Set(s);
                            n.has(l.id) ? n.delete(l.id) : n.add(l.id);
                            return n;
                          })
                        }
                        className="accent-[var(--brand)]"
                      />
                    </Td>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={l.name} size={30} />
                        <div>
                          <p className="font-medium">{l.name}</p>
                          <p className="text-xs text-muted">{l.phone}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <p>{l.service}</p>
                      <p className="text-xs text-muted">{l.city}</p>
                    </Td>
                    <Td className="hidden text-muted md:table-cell">{l.source}</Td>
                    <Td>
                      <LeadStatusBadge status={l.status} />
                    </Td>
                    <Td className="hidden text-right tabular-nums lg:table-cell">{money(l.value)}</Td>
                    <Td className="text-right text-xs whitespace-nowrap text-muted">{relativeTime(l.createdAt)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
          {LEAD_STATUSES.map((status) => {
            const col = filtered.filter((l) => l.status === status);
            return (
              <div
                key={status}
                className="w-72 shrink-0 rounded-2xl bg-surface-2/60 p-2"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => setStatus([e.dataTransfer.getData("id")], status)}
              >
                <div className="flex items-center justify-between px-2 py-2">
                  <LeadStatusBadge status={status} />
                  <span className="text-xs text-muted">
                    {col.length} · {money(col.reduce((s, l) => s + l.value, 0))}
                  </span>
                </div>
                <div className="space-y-2">
                  {col.map((l) => (
                    <button
                      key={l.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("id", l.id)}
                      onClick={() => router.replace(`/leads?id=${l.id}`)}
                      className="w-full cursor-grab rounded-xl border bg-surface p-3 text-left shadow-sm transition hover:border-fg/20 active:cursor-grabbing"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">{l.name}</p>
                        <span className="text-[11px] text-muted">{relativeTime(l.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">{l.service} · {l.city}</p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <Badge>{l.source}</Badge>
                        <span className="text-xs font-medium tabular-nums">{money(l.value)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Sheet
        open={!!open}
        onClose={close}
        title={open?.name ?? ""}
        description={open ? `${open.ref} · received ${relativeTime(open.createdAt)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => open && setStatus([open.id], "Lost")}>Mark lost</Button>
            <Button loading={busy} onClick={async () => { if (!open) return; setBusy(true); const j = await leadToJob(open.id); setBusy(false); if (j) router.push(`/jobs/${j}`); }}>{open?.jobId ? "Open job" : "Create job"}</Button>
          </>
        }
      >
        {open && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-2">
              <a href={`tel:${open.phone}`}><Button variant="secondary" className="w-full"><Phone /> Call</Button></a>
              <a href={`sms:${open.phone}`}><Button variant="secondary" className="w-full"><MessageSquare /> Text</Button></a>
              <a href={`mailto:${open.email}`}><Button variant="secondary" className="w-full"><Mail /> Email</Button></a>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
              {[
                ["Phone", open.phone],
                ["Email", open.email],
                ["Service", open.service],
                ["City", open.city],
                ["Source", open.source],
                ["Est. value", money(open.value)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="mt-0.5 truncate font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <Field label="Status">
              <Select value={open.status} onChange={(e) => setStatus([open.id], e.target.value as LeadStatus)}>
                {LEAD_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
            <div>
              <p className="mb-3 text-xs font-medium text-muted uppercase">Activity</p>
              <ol className="relative space-y-4 border-l pl-5">
                <li><span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-surface bg-brand" /><p className="text-sm">Came in from {open.source}</p><p className="text-xs text-muted">{relativeTime(open.createdAt)}</p></li>
                {open.message && <li><span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-surface bg-border" /><p className="text-sm">“{open.message}”</p><p className="text-xs text-muted">Their message</p></li>}
                {open.notes.map((n) => <li key={n.id}><span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-surface bg-border" /><p className="text-sm">{n.text}</p><p className="text-xs text-muted">Note, {relativeTime(n.at)}</p></li>)}
              </ol>
            </div>
            <Field label="Add a note">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Called back, left voicemail…" />
            </Field>
            <Button variant="outline" size="sm" disabled={!note.trim()} onClick={async () => { if (await addLeadNote(open.id, note.trim())) setNote(""); }}>Save note</Button>
          </div>
        )}
      </Sheet>

      <Sheet
        open={creating}
        onClose={close}
        title="Add a lead"
        description="Log a lead that came in by phone, walk-in or referral."
        footer={
          <>
            <Button variant="outline" onClick={close}>Cancel</Button>
            <Button type="submit" form="new-lead" loading={busy}>Save lead</Button>
          </>
        }
      >
        <form
          id="new-lead"
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            const id = await addLead({
              name: String(f.get("name")),
              phone: String(f.get("phone")),
              email: String(f.get("email")),
              city: String(f.get("city")),
              service: String(f.get("service")),
              source: f.get("source") as Lead["source"],
              value: Number(f.get("value")) || 0,
              message: String(f.get("notes")),
            });
            setBusy(false);
            if (!id) return;
            toast.success("Lead added");
            close();
          }}
        >
          <Field label="Full name"><Input name="name" required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone"><Input name="phone" type="tel" required /></Field>
            <Field label="City"><Input name="city" /></Field>
          </div>
          <Field label="Email"><Input name="email" type="email" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Service">
              <Select name="service">{company.services.map((s) => <option key={s}>{s}</option>)}</Select>
            </Field>
            <Field label="Source">
              <Select name="source" defaultValue="Referral">{SOURCES.map((s) => <option key={s}>{s}</option>)}</Select>
            </Field>
          </div>
          <Field label="Estimated value ($)"><Input name="value" type="number" min={0} step={100} /></Field>
          <Field label="Notes"><Textarea name="notes" /></Field>
        </form>
      </Sheet>
    </>
  );
}

export default function LeadsPage() {
  return (
    <Suspense>
      <LeadsInner />
    </Suspense>
  );
}
