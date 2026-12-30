"use client";

import { Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { BarsChart, Legend, TrendChart, type Series } from "@/components/charts";
import { Button, Card, CardHeader, PageHeader, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { monthly as countMonths } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { money, num } from "@/lib/utils";

const REV: Series[] = [{ key: "revenue", label: "Booked revenue", color: "var(--chart-2)" }];
const SPEND: Series[] = [{ key: "spend", label: "Ad spend", color: "var(--chart-1)" }];
const LEADS: Series[] = [{ key: "leads", label: "Leads", color: "var(--chart-3)" }];

export default function ReportsPage() {
  const [table, setTable] = useState<"chart" | "table">("chart");
  const s = useStore();
  const monthly = useMemo(() => countMonths(s), [s]);
  const ytdRev = monthly.reduce((s, m) => s + m.revenue, 0);
  const ytdSpend = monthly.reduce((s, m) => s + m.spend, 0);

  return (
    <>
      <PageHeader
        title="Reports"
        description="The last 12 months, counted from your own leads and jobs."
        actions={
          <>
            <Segmented value={table} onChange={setTable} options={[{ value: "chart", label: "Charts" }, { value: "table", label: "Table" }]} />
            <Button variant="outline" onClick={() => window.print()}><Printer /> Print</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-xs text-muted">Booked revenue (12 months)</p><p className="mt-1 text-2xl font-semibold tabular-nums">{money(ytdRev)}</p></Card>
        <Card className="p-5"><p className="text-xs text-muted">Ad spend (12 months)</p><p className="mt-1 text-2xl font-semibold tabular-nums">{money(ytdSpend)}</p></Card>
        <Card className="p-5">
          <p className="text-xs text-muted">Booked per $1 of ads</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{ytdSpend ? `${(ytdRev / ytdSpend).toFixed(1)}×` : "No ads yet"}</p>
        </Card>
      </div>

      {table === "chart" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardHeader title="Booked revenue by month" description="Value of jobs, counted in the month they were approved. Includes referrals and repeat customers." />
            <div className="px-3 pt-4 pb-3"><TrendChart data={monthly} x="month" series={REV} format={(n) => `$${Math.round(n / 1000)}k`} height={260} /></div>
          </Card>
          <Card>
            <CardHeader title="Ad spend" action={<Legend series={SPEND} />} />
            <div className="px-3 pt-4 pb-3"><BarsChart data={monthly} x="month" series={SPEND} format={(n) => `$${(n / 1000).toFixed(1)}k`} height={220} /></div>
          </Card>
          <Card>
            <CardHeader title="Leads" action={<Legend series={LEADS} />} />
            <div className="px-3 pt-4 pb-3"><BarsChart data={monthly} x="month" series={LEADS} height={220} /></div>
          </Card>
        </div>
      ) : (
        <Card className="mt-4 overflow-hidden">
          <Table>
            <thead><tr><Th>Month</Th><Th className="text-right">Leads</Th><Th className="text-right">Ad spend</Th><Th className="text-right">Cost / lead</Th><Th className="text-right">Revenue</Th><Th className="text-right">Per $1 of ads</Th></tr></thead>
            <tbody>
              {monthly.map((m) => (
                <Tr key={m.key}>
                  <Td className="font-medium">{m.month}</Td>
                  <Td className="text-right tabular-nums">{num(m.leads)}</Td>
                  <Td className="text-right tabular-nums">{money(m.spend)}</Td>
                  <Td className="text-right tabular-nums">{m.leads && m.spend ? money(m.spend / m.leads) : ""}</Td>
                  <Td className="text-right tabular-nums">{money(m.revenue)}</Td>
                  <Td className="text-right tabular-nums">{m.spend ? `${(m.revenue / m.spend).toFixed(1)}×` : ""}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </>
  );
}
