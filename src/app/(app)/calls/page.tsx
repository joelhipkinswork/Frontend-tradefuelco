"use client";

import { PhoneCall, PhoneIncoming, PhoneMissed, Timer, Voicemail } from "lucide-react";
import { useState } from "react";
import { BarsChart, Legend, type Series } from "@/components/charts";
import { useDateRange } from "@/components/shell/date-range";
import { StatCard } from "@/components/stat-card";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { daily } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { relativeTime } from "@/lib/utils";

const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const SERIES: Series[] = [
  { key: "answered", label: "Answered", color: "var(--chart-2)" },
  { key: "missed", label: "Missed", color: "var(--chart-1)" },
];

export default function CallsPage() {
  const [filter, setFilter] = useState<"all" | "Answered" | "Missed" | "Voicemail">("all");
  const s = useStore();
  const { days } = useDateRange();
  const since = Date.now() - days * 86_400_000;
  const calls = s.calls.filter((c) => new Date(c.at).getTime() > since);
  const rows = calls.filter((c) => filter === "all" || c.outcome === filter);
  const answered = calls.filter((c) => c.outcome === "Answered");
  const chart = daily(s, 14);

  return (
    <>
      <PageHeader title="Calls" description="Calls to your business and where they came from." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total calls" value={String(calls.length)} icon={PhoneCall} />
        <StatCard label="First-time callers" value={String(calls.filter((c) => c.firstTime).length)} icon={PhoneIncoming} />
        <StatCard label="Missed" value={String(calls.filter((c) => c.outcome !== "Answered").length)} icon={PhoneMissed} />
        <StatCard label="Avg. talk time" value={answered.length ? dur(Math.round(answered.reduce((n, c) => n + c.durationSec, 0) / answered.length)) : "0:00"} icon={Timer} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Calls per day" description="Last 14 days" action={<Legend series={SERIES} />} />
        <div className="px-3 pt-4 pb-3">
          <BarsChart data={chart} x="label" series={SERIES} stacked height={220} />
        </div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        <CardHeader
          title="Call log"
          className="pb-4"
          action={
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "Answered", label: "Answered" },
                { value: "Missed", label: "Missed" },
                { value: "Voicemail", label: "Voicemail" },
              ]}
            />
          }
        />
        {rows.length === 0 && <EmptyState icon={PhoneCall} title="No calls here" description="Calls show up once your call tracking number is connected." />}
        <Table className={rows.length ? undefined : "hidden"}>
          <thead>
            <tr>
              <Th>Caller</Th>
              <Th className="hidden md:table-cell">Source</Th>
              <Th>Outcome</Th>
              <Th className="text-right">Duration</Th>
              <Th className="hidden sm:table-cell" />
              <Th className="text-right">When</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <Tr key={c.id}>
                <Td>
                  <p className="flex items-center gap-2 font-medium">
                    {c.caller} {c.firstTime && <Badge tone="brand">New</Badge>}
                  </p>
                  <p className="text-xs text-muted">{c.phone}</p>
                </Td>
                <Td className="hidden text-muted md:table-cell">{c.source}</Td>
                <Td>
                  {c.outcome === "Answered" ? (
                    <Badge tone="success" dot>Answered</Badge>
                  ) : c.outcome === "Missed" ? (
                    <Badge tone="danger" dot>Missed</Badge>
                  ) : (
                    <Badge tone="warning"><Voicemail className="size-3" /> Voicemail</Badge>
                  )}
                </Td>
                <Td className="text-right tabular-nums">{c.outcome === "Missed" ? "" : dur(c.durationSec)}</Td>
                <Td className="hidden sm:table-cell">
                  {c.outcome !== "Answered" && <a href={`tel:${c.phone}`}><Button variant="outline" size="sm"><PhoneCall /> Call back</Button></a>}
                </Td>
                <Td className="text-right text-xs whitespace-nowrap text-muted">{relativeTime(c.at)}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
