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
import { TodoList } from "@/components/todo-list";
import { daily, delta, monthSpend, sum } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { SOURCES } from "@/lib/types";
import { money, num, relativeTime } from "@/lib/utils";

const TREND: Series[] = [
  { key: "leads", label: "Leads", color: "var(--chart-1)" },
  { key: "booked", label: "Booked jobs", color: "var(--chart-2)" },
];

export default function OverviewPage() {
  const { user } = useAuth();
  const s = useStore();
  const { leads, appointments, campaigns } = s;
  const { days } = useDateRange();
  const [metric, setMetric] = useState<"leads" | "spend">("leads");
  const { window, totals, change } = useMemo(() => {
    const window = daily(s, days), before = daily(s, days, days);
    const add = (rows: typeof window) => ({ leads: sum(rows, "leads"), calls: sum(rows, "calls"), booked: sum(rows, "booked"), spend: sum(rows, "spend") });
    const totals = add(window), old = add(before);
    const cpl = (t: typeof totals) => (t.leads && t.spend ? t.spend / t.leads : 0);
    // Only 13 months are loaded, so a whole year has nothing complete to compare with.
    const vs = (now: number, then: number) => (days > 90 ? undefined : delta(now, then));
    return { window, totals: { ...totals, cpl: cpl(totals) }, change: { leads: vs(totals.leads, old.leads), calls: vs(totals.calls, old.calls), booked: vs(totals.booked, old.booked), cpl: cpl(totals) ? vs(cpl(totals), cpl(old)) : undefined } };
  }, [s, days]);
  const since = window[0]!.date;
  const bySource = SOURCES.map((x) => ({ source: x.replace(" Ads", ""), leads: leads.filter((l) => l.source === x && l.createdAt >= since).length })).sort((a, b) => b.leads - a.leads);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{greet},</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{user?.name?.split(" ")[0] ?? "there"}</h1>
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

      <Card className="mb-4 pb-1">
        <CardHeader title="Waiting on you" className="pb-3" action={<Link href="/assistant" className="text-xs font-medium text-brand-text hover:underline">Ask the assistant</Link>} />
        <TodoList limit={3} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Leads" value={num(totals.leads)} delta={change.leads} icon={Inbox} trend={window.map((d) => d.leads)} />
        <StatCard label="Phone calls" value={num(totals.calls)} delta={change.calls} icon={PhoneCall} trend={window.map((d) => d.calls)} />
        <StatCard label="Booked jobs" value={num(totals.booked)} delta={change.booked} icon={CalendarCheck} trend={window.map((d) => d.booked)} />
        <StatCard label="Cost per lead" value={totals.cpl ? money(totals.cpl) : "None yet"} delta={change.cpl} goodWhenUp={false} icon={Target} />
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
          <CardHeader title="Leads by source" description={`Last ${window.length} days`} />
          <ul className="space-y-3.5 p-5">
            {bySource.map((s) => (
              <li key={s.source}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{s.source}</span>
                  <span className="font-medium tabular-nums">{s.leads}</span>
                </div>
                <Progress value={(s.leads / Math.max(1, bySource[0]!.leads)) * 100} />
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
            description="Newest first. Call them back while they are still looking."
            action={
              <Link href="/leads" className="text-xs font-medium text-brand-text hover:underline">
                View all
              </Link>
            }
          />
          <ul className="mt-3">
            {leads.length === 0 && <li className="px-5 pb-5 text-sm text-muted">No leads yet. They show up here as soon as someone fills in your website form, or you add one.</li>}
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

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader
              title="Upcoming appointments"
              action={
                <Link href="/appointments" className="text-xs font-medium text-brand-text hover:underline">
                  Calendar
                </Link>
              }
            />
            <ul className="space-y-1 p-3">
              {appointments
                .filter((a) => a.status !== "Completed" && new Date(a.start).getTime() > Date.now())
                .sort((a, b) => a.start.localeCompare(b.start))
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
            <CardHeader title="Budget pacing" description={`${new Date().toLocaleDateString("en-US", { month: "long" })} so far`} />
            <ul className="space-y-4 p-5">
              {!campaigns.length && <li className="text-sm text-muted">Trade Fuel adds your campaigns here once they run.</li>}
              {campaigns
                .filter((c) => c.status !== "Paused")
                .slice(0, 4)
                .map((c) => ({ ...c, used: c.budget ? monthSpend(s, c.id) / c.budget : 0 }))
                .map((c) => (
                  <li key={c.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">{c.name}</span>
                      {c.status === "Learning" ? <Badge tone="info">Learning</Badge> : <span className="text-xs text-muted tabular-nums">{Math.round(c.used * 100)}%</span>}
                    </div>
                    <Progress value={c.used * 100} tone={c.used > 0.9 ? "brand" : "success"} />
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
