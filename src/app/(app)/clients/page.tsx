"use client";

import { Building2, DollarSign, Inbox, MessageCircleQuestion, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { InviteLink } from "@/components/invite-link";
import { QuickForm } from "@/components/quick-form";
import { TRADES } from "@/components/shell/workspace-gate";
import { StatCard } from "@/components/stat-card";
import { Badge, Button, Card, EmptyState, Input, PageHeader, Skeleton, Table, Td, Th, Tr } from "@/components/ui";
import { api } from "@/lib/api";
import { openCompany } from "@/lib/store";
import { PLANS, type ClientRow, type SendResult } from "@/lib/types";
import { money } from "@/lib/utils";

const TONE = { Active: "success", "At risk": "danger", Onboarding: "info", Paused: "neutral" } as const;

/** Trade Fuel team only: GET /crm/clients answers 403 to anyone else. */
export default function ClientsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<ClientRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [invited, setInvited] = useState<{ link: string; emailed: boolean } | null>(null);
  const reload = useCallback(() => api<ClientRow[]>("/crm/clients").then((r) => { setRows(r); setError(null); }).catch((e) => setError((e as Error).message)), []);
  useEffect(() => void reload(), [reload]);

  const real = rows?.filter((c) => !c.isDemo) ?? [];
  const shown = rows?.filter((c) => `${c.name} ${c.owner} ${c.trade}`.toLowerCase().includes(q.toLowerCase())) ?? [];
  const sum = (k: "billed" | "leads30" | "openRequests") => real.reduce((n, c) => n + c[k], 0);
  const open = async (id: string) => { await openCompany(id); router.push("/"); };

  return (
    <>
      <PageHeader title="Clients" description="Every contractor on Trade Fuel (team only). Open one to see their dashboard." actions={<Button onClick={() => setAdding(true)}><Plus /> Add client</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clients" value={String(real.length)} icon={Building2} />
        <StatCard label="Billed (30 days)" value={money(sum("billed"))} icon={DollarSign} />
        <StatCard label="Leads delivered (30 days)" value={String(sum("leads30"))} icon={Inbox} />
        <StatCard label="Open requests" value={String(sum("openRequests"))} icon={MessageCircleQuestion} />
      </div>
      <div className="relative my-4 max-w-xs">
        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients…" className="pl-9" />
      </div>
      <Card className="overflow-hidden">
        {error ? <EmptyState icon={Building2} title="Couldn't load clients" description={error} action={<Button variant="outline" onClick={reload}>Try again</Button>} /> : !rows ? <Skeleton className="m-5 h-40" /> : shown.length === 0 ? <EmptyState icon={Building2} title="No clients found" /> : (
          <Table>
            <thead><tr><Th>Company</Th><Th>Plan</Th><Th className="text-right">Billed 30d</Th><Th className="text-right">Leads 30d</Th><Th className="text-right">Per lead</Th><Th className="text-right">Requests</Th><Th>Status</Th></tr></thead>
            <tbody>
              {shown.map((c) => (
                <Tr key={c.id} className="cursor-pointer" onClick={() => open(c.id)}>
                  <Td><button className="text-left font-medium hover:underline">{c.name}{c.isDemo && <span className="font-normal text-muted"> (sample)</span>}</button><p className="text-xs text-muted">{[c.owner, c.trade].filter(Boolean).join(" · ")}</p></Td>
                  <Td>{c.plan || "None"}</Td>
                  <Td className="text-right tabular-nums">{money(c.billed)}</Td>
                  <Td className="text-right tabular-nums">{c.leads30}</Td>
                  <Td className="text-right tabular-nums">{c.leads30 && c.spend30 ? money(c.spend30 / c.leads30) : ""}</Td>
                  <Td className="text-right tabular-nums">{c.openRequests || ""}</Td>
                  <Td><Badge tone={TONE[c.status]} dot>{c.status}</Badge></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {rows && !rows.some((c) => c.isDemo) && <Button className="mt-4" variant="outline" onClick={() => api<{ id: string }>("/crm/clients/sample", { method: "POST" }).then((r) => open(r.id)).catch((e) => toast.error((e as Error).message))}>Add the sample business</Button>}

      {adding && (
        <QuickForm
          title="Add a client"
          description="The owner gets a link to create their login."
          submit="Add client"
          fields={[{ name: "name", label: "Business name" }, { name: "trade", label: "Trade", options: TRADES }, { name: "ownerEmail", label: "Owner's email", type: "email" }, { name: "plan", label: "Plan", options: PLANS }]}
          onSave={async (v) => {
            try {
              const r = await api<{ invite: SendResult & { link: string } }>("/crm/clients", { method: "POST", body: JSON.stringify(v) });
              setInvited(r.invite);
              void reload();
              return true;
            } catch (e) {
              toast.error((e as Error).message);
              return false;
            }
          }}
          onClose={() => setAdding(false)}
        />
      )}
      {invited && <InviteLink {...invited} onClose={() => setInvited(null)} />}
    </>
  );
}
