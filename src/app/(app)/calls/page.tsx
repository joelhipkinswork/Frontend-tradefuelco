"use client";

import { Pause, Play, PhoneCall, PhoneIncoming, PhoneMissed, Timer, Voicemail } from "lucide-react";
import { useState } from "react";
import { BarsChart, Legend, type Series } from "@/components/charts";
import { StatCard } from "@/components/stat-card";
import { Badge, Button, Card, CardHeader, PageHeader, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { calls, daily } from "@/lib/mock";
import { relativeTime } from "@/lib/utils";

const dur = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const SERIES: Series[] = [
  { key: "answered", label: "Answered", color: "var(--chart-2)" },
  { key: "missed", label: "Missed", color: "var(--chart-1)" },
];

export default function CallsPage() {
  const [filter, setFilter] = useState<"all" | "Answered" | "Missed" | "Voicemail">("all");
  const [playing, setPlaying] = useState<string | null>(null);
  const rows = calls.filter((c) => filter === "all" || c.outcome === filter);
  const answered = calls.filter((c) => c.outcome === "Answered");
  const chart = daily.slice(-14).map((d) => ({ label: d.label, answered: Math.round(d.calls * 0.8), missed: d.calls - Math.round(d.calls * 0.8) }));

  return (
    <>
      <PageHeader title="Calls" description="Tracked calls from your ads, website and Google Business Profile." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total calls" value={String(calls.length)} delta={9.3} icon={PhoneCall} />
        <StatCard label="First-time callers" value={String(calls.filter((c) => c.firstTime).length)} delta={4.1} icon={PhoneIncoming} />
        <StatCard label="Missed" value={String(calls.filter((c) => c.outcome !== "Answered").length)} delta={-12} goodWhenUp={false} icon={PhoneMissed} />
        <StatCard label="Avg. talk time" value={dur(Math.round(answered.reduce((s, c) => s + c.durationSec, 0) / answered.length))} icon={Timer} />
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
        <Table>
          <thead>
            <tr>
              <Th>Caller</Th>
              <Th className="hidden md:table-cell">Source</Th>
              <Th>Outcome</Th>
              <Th className="text-right">Duration</Th>
              <Th className="hidden sm:table-cell">Recording</Th>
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
                <Td className="text-right tabular-nums">{c.outcome === "Missed" ? "—" : dur(c.durationSec)}</Td>
                <Td className="hidden sm:table-cell">
                  {c.outcome !== "Missed" ? (
                    <Button variant="ghost" size="sm" onClick={() => setPlaying(playing === c.id ? null : c.id)}>
                      {playing === c.id ? <Pause /> : <Play />} {playing === c.id ? "Playing" : "Play"}
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm"><PhoneCall /> Call back</Button>
                  )}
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
