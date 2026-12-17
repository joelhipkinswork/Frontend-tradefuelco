"use client";

import { Megaphone, MousePointerClick, Pause, Play, Target, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatCard } from "@/components/stat-card";
import { Badge, Button, Card, PageHeader, Progress, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { campaigns as seed, type Campaign } from "@/lib/mock";
import { money, num, pct } from "@/lib/utils";

const STATUS_TONE = { Active: "success", Paused: "neutral", Learning: "info" } as const;

export default function CampaignsPage() {
  const [rows, setRows] = useState<Campaign[]>(seed);
  const [channel, setChannel] = useState<"all" | Campaign["channel"]>("all");
  const shown = rows.filter((c) => channel === "all" || c.channel === channel);
  const sum = (k: keyof Campaign) => shown.reduce((s, c) => s + (c[k] as number), 0);

  const toggle = (id: string) =>
    setRows((rs) =>
      rs.map((c) => {
        if (c.id !== id) return c;
        const status = c.status === "Paused" ? "Active" : "Paused";
        toast.success(`${c.name} ${status === "Paused" ? "paused" : "resumed"}`, { description: "Your strategist has been notified." });
        return { ...c, status };
      }),
    );

  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Google Ads, Local Services Ads and Meta campaigns managed by Trade Fuel."
        actions={
          <Segmented
            value={channel}
            onChange={setChannel}
            options={[
              { value: "all", label: "All" },
              { value: "Google Ads", label: "Google" },
              { value: "Google LSA", label: "LSA" },
              { value: "Meta Ads", label: "Meta" },
            ]}
          />
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Spend (month)" value={money(sum("spend"))} icon={Wallet} />
        <StatCard label="Clicks" value={num(sum("clicks"))} delta={7.8} icon={MousePointerClick} />
        <StatCard label="Leads" value={num(sum("leads"))} delta={11.2} icon={Megaphone} />
        <StatCard label="Cost per lead" value={money(sum("spend") / Math.max(1, sum("leads")))} delta={-4.3} goodWhenUp={false} icon={Target} />
      </div>

      <Card className="mt-4 overflow-hidden">
        <Table>
          <thead>
            <tr>
              <Th>Campaign</Th>
              <Th>Status</Th>
              <Th className="min-w-40">Budget used</Th>
              <Th className="text-right">Impr.</Th>
              <Th className="text-right">CTR</Th>
              <Th className="text-right">Leads</Th>
              <Th className="text-right">CPL</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <Tr key={c.id}>
                <Td>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-muted">{c.channel}</p>
                </Td>
                <Td><Badge tone={STATUS_TONE[c.status]} dot>{c.status}</Badge></Td>
                <Td>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="tabular-nums">{money(c.spend)}</span>
                    <span className="text-muted tabular-nums">of {money(c.budget)}</span>
                  </div>
                  <Progress value={(c.spend / c.budget) * 100} />
                </Td>
                <Td className="text-right tabular-nums">{num(c.impressions)}</Td>
                <Td className="text-right tabular-nums">{pct((c.clicks / c.impressions) * 100)}</Td>
                <Td className="text-right font-medium tabular-nums">{c.leads}</Td>
                <Td className="text-right tabular-nums">{money(c.spend / c.leads)}</Td>
                <Td className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => toggle(c.id)}>
                    {c.status === "Paused" ? <><Play /> Resume</> : <><Pause /> Pause</>}
                  </Button>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
