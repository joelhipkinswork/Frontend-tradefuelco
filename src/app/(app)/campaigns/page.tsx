"use client";

import { ListPlus, Megaphone, MousePointerClick, Pencil, Plus, Target, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { QuickForm } from "@/components/quick-form";
import { StatCard } from "@/components/stat-card";
import { Badge, Button, Card, EmptyState, PageHeader, Progress, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { isTeam, useAuth } from "@/lib/auth";
import { campaignTotals, dayKey, monthSpend } from "@/lib/stats";
import { saveAdStat, saveCampaign, useStore } from "@/lib/store";
import { CAMPAIGN_CHANNELS, CAMPAIGN_STATUSES, type Campaign } from "@/lib/types";
import { money, num, pct } from "@/lib/utils";

const STATUS_TONE = { Active: "success", Paused: "neutral", Learning: "info" } as const;

export default function CampaignsPage() {
  const s = useStore();
  const team = isTeam(useAuth().user);
  const [channel, setChannel] = useState<"all" | Campaign["channel"]>("all");
  const [edit, setEdit] = useState<Campaign | "new" | null>(null);
  const [numbers, setNumbers] = useState<Campaign | null>(null);
  const shown = s.campaigns.filter((c) => channel === "all" || c.channel === channel).map((c) => ({ ...c, ...campaignTotals(s, c.id), month: monthSpend(s, c.id) }));
  const sum = (k: "spend" | "clicks" | "leads") => shown.reduce((n, c) => n + c[k], 0);

  return (
    <>
      <PageHeader
        title="Campaigns"
        description="Your Google, Local Services and Meta ads, run by Trade Fuel."
        actions={
          <>
            <Segmented value={channel} onChange={setChannel} options={[{ value: "all", label: "All" }, { value: "Google Ads", label: "Google" }, { value: "Google LSA", label: "LSA" }, { value: "Meta Ads", label: "Meta" }]} />
            {team && <Button onClick={() => setEdit("new")}><Plus /> Add campaign</Button>}
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Spend (30 days)" value={money(sum("spend"))} icon={Wallet} />
        <StatCard label="Clicks (30 days)" value={num(sum("clicks"))} icon={MousePointerClick} />
        <StatCard label="Leads (30 days)" value={num(sum("leads"))} icon={Megaphone} />
        <StatCard label="Cost per lead" value={sum("leads") ? money(sum("spend") / sum("leads")) : "None yet"} icon={Target} />
      </div>

      <Card className="mt-4 overflow-hidden">
        {shown.length === 0 ? <EmptyState icon={Megaphone} title="No campaigns yet" description={team ? "Add the campaigns you run for this client." : "Trade Fuel adds them here once your ads are running."} /> : (
          <Table>
            <thead><tr><Th>Campaign</Th><Th>Status</Th><Th className="min-w-40">Budget this month</Th><Th className="text-right">Shown</Th><Th className="text-right">Clicked</Th><Th className="text-right">Leads</Th><Th className="text-right">Per lead</Th>{team && <Th />}</tr></thead>
            <tbody>
              {shown.map((c) => (
                <Tr key={c.id}>
                  <Td><p className="font-medium">{c.name}</p><p className="text-xs text-muted">{c.channel}</p></Td>
                  <Td><Badge tone={STATUS_TONE[c.status]} dot>{c.status}</Badge></Td>
                  <Td>
                    <div className="mb-1 flex justify-between text-xs"><span className="tabular-nums">{money(c.month)}</span><span className="text-muted tabular-nums">of {money(c.budget)}</span></div>
                    <Progress value={c.budget ? (c.month / c.budget) * 100 : 0} />
                  </Td>
                  <Td className="text-right tabular-nums">{num(c.impressions)}</Td>
                  <Td className="text-right tabular-nums">{c.impressions ? pct((c.clicks / c.impressions) * 100) : ""}</Td>
                  <Td className="text-right font-medium tabular-nums">{c.leads}</Td>
                  <Td className="text-right tabular-nums">{c.leads ? money(c.spend / c.leads) : ""}</Td>
                  {team && <Td className="text-right whitespace-nowrap"><Button variant="ghost" size="sm" onClick={() => setNumbers(c)}><ListPlus /> Add numbers</Button><Button variant="ghost" size="icon" aria-label="Edit campaign" onClick={() => setEdit(c)}><Pencil /></Button></Td>}
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted">Shown, clicked, leads and cost per lead cover the last 30 days.{team && " Numbers are typed in by day until the ad accounts are connected. Changing a status here doesn't change the live campaign."}</p>

      {edit && (
        <QuickForm
          key={edit === "new" ? "new" : edit.id}
          title={edit === "new" ? "Add a campaign" : "Edit campaign"}
          fields={[
            { name: "name", label: "Name", value: edit === "new" ? "" : edit.name },
            { name: "channel", label: "Where it runs", options: CAMPAIGN_CHANNELS, value: edit === "new" ? undefined : edit.channel },
            { name: "status", label: "Status", options: CAMPAIGN_STATUSES, value: edit === "new" ? undefined : edit.status },
            { name: "budget", label: "Monthly budget ($)", type: "number", step: "0.01", value: edit === "new" ? "" : edit.budget },
          ]}
          onSave={(v) => saveCampaign({ ...v, budget: Number(v.budget) }, edit === "new" ? undefined : edit.id)}
          onClose={() => setEdit(null)}
        />
      )}
      {numbers && (
        <QuickForm
          title={`Numbers for ${numbers.name}`}
          description="One day at a time. Saving the same day again replaces it."
          fields={[
            { name: "date", label: "Day", type: "date", value: dayKey(new Date(Date.now() - 86_400_000)) }, { name: "spend", label: "Spent ($)", type: "number", step: "0.01" },
            { name: "impressions", label: "Times shown", type: "number" }, { name: "clicks", label: "Clicks", type: "number" }, { name: "leads", label: "Leads", type: "number" },
          ]}
          onSave={async (v) => { const ok = await saveAdStat(numbers.id, { date: v.date, spend: Number(v.spend), impressions: Number(v.impressions), clicks: Number(v.clicks), leads: Number(v.leads) }); if (ok) toast.success("Numbers saved"); return ok; }}
          onClose={() => setNumbers(null)}
        />
      )}
    </>
  );
}
