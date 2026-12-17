"use client";

import { CalendarCheck, DollarSign, Inbox, MapPin, PhoneCall, Plus, Target } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BarsChart, Legend, TrendChart, type Series } from "@/components/charts";
import { useDateRange } from "@/components/shell/date-range";
import { StatCard } from "@/components/stat-card";
import { LeadStatusBadge } from "@/components/status";
import { Avatar, Badge, Button, Card, CardHeader, Progress, Segmented } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { appointments, campaigns, daily, leads, SOURCES } from "@/lib/mock";
import { money, num, relativeTime } from "@/lib/utils";

const TREND: Series[] = [
  { key: "leads", label: "Leads", color: "var(--chart-1)" },
  { key: "booked", label: "Booked jobs", color: "var(--chart-2)" },
];

export default function OverviewPage() {
  const { user } = useAuth();
  const { days } = useDateRange();
  const [metric, setMetric] = useState<"leads" | "spend">("leads");
  const window = daily.slice(-Math.min(days, 30));
  const totals = useMemo(
    () => ({
      leads: window.reduce((s, d) => s + d.leads, 0),
      calls: window.reduce((s, d) => s + d.calls, 0),
      booked: window.reduce((s, d) => s + d.booked, 0),
      spend: window.reduce((s, d) => s + d.spend, 0),
    }),
    [window],
  );
  const bySource = SOURCES.map((s) => ({ source: s.replace(" Ads", ""), leads: leads.filter((l) => l.source === s).length })).sort(
    (a, b) => b.leads - a.leads,
  );
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{greet},</p>
          <h1 className="text-2xl font-semibold tracking-tight">{user?.name?.split(" ")[0] ?? "there"} 👋</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/reports">
            <Button variant="outline">View report</Button>
          </Link>
          <Link href="/leads?new=1">
            <Button>
              <Plus /> Add lead
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Leads" value={num(totals.leads)} delta={12.4} icon={Inbox} trend={window.map((d) => d.leads)} />
        <StatCard label="Phone calls" value={num(totals.calls)} delta={8.1} icon={PhoneCall} trend={window.map((d) => d.calls)} />
        <StatCard label="Booked jobs" value={num(totals.booked)} delta={5.6} icon={CalendarCheck} trend={window.map((d) => d.booked)} />
        <StatCard label="Cost per lead" value={money(totals.spend / totals.leads)} delta={-6.2} goodWhenUp={false} icon={Target} trend={window.map((d) => d.spend / d.leads)} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={metric === "leads" ? "Leads & booked jobs" : "Ad spend"}
            description={`Last ${window.length} days`}
            action={
              <Segmented
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "leads", label: "Leads" },
                  { value: "spend", label: "Spend" },
                ]}
              />
            }
          />
          <div className="px-3 pt-4 pb-3">
            {metric === "leads" ? (
              <>
                <Legend series={TREND} className="mb-2 px-2" />
                <TrendChart data={window} x="label" series={TREND} />
              </>
            ) : (
              <BarsChart data={window} x="label" series={[{ key: "spend", label: "Spend", color: "var(--chart-1)" }]} format={(n) => money(n)} height={300} />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Leads by source" description="Where this month's leads came from" />
          <ul className="space-y-3.5 p-5">
            {bySource.map((s) => (
              <li key={s.source}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{s.source}</span>
                  <span className="font-medium tabular-nums">{s.leads}</span>
                </div>
                <Progress value={(s.leads / bySource[0]!.leads) * 100} />
              </li>
            ))}
          </ul>
          <div className="mx-5 mb-5 flex items-center justify-between rounded-xl bg-surface-2 px-4 py-3">
            <div>
              <p className="text-xs text-muted">Total ad spend</p>
              <p className="text-lg font-semibold tabular-nums">{money(totals.spend)}</p>
            </div>
            <DollarSign className="size-5 text-muted" />
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Latest leads"
            description="Reply within 5 minutes to double your booking rate"
            action={
              <Link href="/leads" className="text-xs font-medium text-brand hover:underline">
                View all
              </Link>
            }
          />
          <ul className="mt-3">
            {leads.slice(0, 6).map((l) => (
              <li key={l.id} className="border-t first:border-t-0">
                <Link href={`/leads?id=${l.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-surface-2/50">
                  <Avatar name={l.name} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{l.name}</p>
                    <p className="truncate text-xs text-muted">
                      {l.service} · {l.city}
                    </p>
                  </div>
                  <span className="hidden text-xs text-muted sm:block">{l.source}</span>
                  <LeadStatusBadge status={l.status} />
                  <span className="w-16 text-right text-xs text-muted">{relativeTime(l.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Upcoming appointments"
              action={
                <Link href="/appointments" className="text-xs font-medium text-brand hover:underline">
                  Calendar
                </Link>
              }
            />
            <ul className="space-y-1 p-3">
              {appointments
                .filter((a) => a.status !== "Completed")
                .slice(0, 4)
                .map((a) => {
                  const d = new Date(a.start);
                  return (
                    <li key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2/60">
                      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border bg-surface-2/60 leading-none">
                        <span className="text-[10px] text-muted uppercase">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                        <span className="text-sm font-semibold">{d.getDate()}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{a.service} · {a.customer}</p>
                        <p className="flex items-center gap-1 truncate text-xs text-muted">
                          <MapPin className="size-3" /> {a.address}
                        </p>
                      </div>
                      <span className="text-xs text-muted">{d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
                    </li>
                  );
                })}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Budget pacing" description="December" />
            <ul className="space-y-4 p-5">
              {campaigns
                .filter((c) => c.status !== "Paused")
                .slice(0, 4)
                .map((c) => (
                  <li key={c.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">{c.name}</span>
                      {c.status === "Learning" ? <Badge tone="info">Learning</Badge> : <span className="text-xs text-muted tabular-nums">{Math.round((c.spend / c.budget) * 100)}%</span>}
                    </div>
                    <Progress value={(c.spend / c.budget) * 100} tone={c.spend / c.budget > 0.9 ? "brand" : "success"} />
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
