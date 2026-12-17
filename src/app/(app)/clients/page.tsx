"use client";

import { Building2, DollarSign, HeartPulse, Inbox, Search } from "lucide-react";
import { useState } from "react";
import { StatCard } from "@/components/stat-card";
import { Badge, Card, Input, PageHeader, Progress, Table, Td, Th, Tr } from "@/components/ui";
import { clients } from "@/lib/mock";
import { money } from "@/lib/utils";

const TONE = { Active: "success", "At risk": "danger", Onboarding: "info" } as const;

export default function ClientsPage() {
  const [q, setQ] = useState("");
  const rows = clients.filter((c) => `${c.company} ${c.owner} ${c.trade}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Clients" description="Every contractor on a Trade Fuel plan (team only)." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active clients" value={String(clients.length)} icon={Building2} />
        <StatCard label="MRR" value={money(clients.reduce((s, c) => s + c.mrr, 0))} delta={6.5} icon={DollarSign} />
        <StatCard label="Leads delivered (30d)" value={String(clients.reduce((s, c) => s + c.leads30, 0))} delta={10.2} icon={Inbox} />
        <StatCard label="At risk" value={String(clients.filter((c) => c.status === "At risk").length)} icon={HeartPulse} />
      </div>
      <div className="relative my-4 max-w-xs">
        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients…" className="pl-9" />
      </div>
      <Card className="overflow-hidden">
        <Table>
          <thead><tr><Th>Company</Th><Th>Plan</Th><Th className="text-right">MRR</Th><Th className="text-right">Leads 30d</Th><Th className="text-right">CPL</Th><Th className="min-w-32">Health</Th><Th>Status</Th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <Tr key={c.id}>
                <Td><p className="font-medium">{c.company}</p><p className="text-xs text-muted">{c.owner} · {c.trade}</p></Td>
                <Td>{c.plan}</Td>
                <Td className="text-right tabular-nums">{money(c.mrr)}</Td>
                <Td className="text-right tabular-nums">{c.leads30}</Td>
                <Td className="text-right tabular-nums">{money(c.cpl)}</Td>
                <Td><div className="flex items-center gap-2"><Progress value={c.health} tone={c.health >= 80 ? "success" : "brand"} /><span className="w-7 text-xs text-muted tabular-nums">{c.health}</span></div></Td>
                <Td><Badge tone={TONE[c.status]} dot>{c.status}</Badge></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
