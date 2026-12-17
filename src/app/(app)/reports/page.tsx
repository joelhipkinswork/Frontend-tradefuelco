"use client";

import { Download, FileText, Printer, TrendingUp } from "lucide-react";
import { useState } from "react";
import { BarsChart, Legend, TrendChart, type Series } from "@/components/charts";
import { Badge, Button, Card, CardHeader, PageHeader, Segmented, Table, Td, Th, Tr } from "@/components/ui";
import { monthly } from "@/lib/mock";
import { money, num } from "@/lib/utils";

const REV: Series[] = [{ key: "revenue", label: "Booked revenue", color: "var(--chart-2)" }];
const SPEND: Series[] = [{ key: "spend", label: "Ad spend", color: "var(--chart-1)" }];
const LEADS: Series[] = [{ key: "leads", label: "Leads", color: "var(--chart-3)" }];

export default function ReportsPage() {
  const [table, setTable] = useState<"chart" | "table">("chart");
  const ytdRev = monthly.reduce((s, m) => s + m.revenue, 0);
  const ytdSpend = monthly.reduce((s, m) => s + m.spend, 0);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Monthly results and return on ad spend."
        actions={
          <>
            <Segmented value={table} onChange={setTable} options={[{ value: "chart", label: "Charts" }, { value: "table", label: "Table" }]} />
            <Button variant="outline" onClick={() => window.print()}><Printer /> Print</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-xs text-muted">Booked revenue (YTD)</p><p className="mt-1 text-2xl font-semibold tabular-nums">{money(ytdRev)}</p></Card>
        <Card className="p-5"><p className="text-xs text-muted">Ad spend (YTD)</p><p className="mt-1 text-2xl font-semibold tabular-nums">{money(ytdSpend)}</p></Card>
        <Card className="p-5">
          <p className="text-xs text-muted">Return on ad spend</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-semibold tabular-nums">{(ytdRev / ytdSpend).toFixed(1)}× <Badge tone="success"><TrendingUp className="size-3" /> healthy</Badge></p>
        </Card>
      </div>

      {table === "chart" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardHeader title="Booked revenue by month" description="Jobs your team marked won, 2026" />
            <div className="px-3 pt-4 pb-3"><TrendChart data={monthly} x="month" series={REV} format={(n) => `$${Math.round(n / 1000)}k`} height={260} /></div>
          </Card>
          <Card>
            <CardHeader title="Ad spend" action={<Legend series={SPEND} />} />
            <div className="px-3 pt-4 pb-3"><BarsChart data={monthly} x="month" series={SPEND} format={(n) => `$${(n / 1000).toFixed(0)}k`} height={220} /></div>
          </Card>
          <Card>
            <CardHeader title="Leads" action={<Legend series={LEADS} />} />
            <div className="px-3 pt-4 pb-3"><BarsChart data={monthly} x="month" series={LEADS} height={220} /></div>
          </Card>
        </div>
      ) : (
        <Card className="mt-4 overflow-hidden">
          <Table>
            <thead><tr><Th>Month</Th><Th className="text-right">Leads</Th><Th className="text-right">Ad spend</Th><Th className="text-right">Cost / lead</Th><Th className="text-right">Revenue</Th><Th className="text-right">ROAS</Th></tr></thead>
            <tbody>
              {monthly.map((m) => (
                <Tr key={m.month}>
                  <Td className="font-medium">{m.month}</Td>
                  <Td className="text-right tabular-nums">{num(m.leads)}</Td>
                  <Td className="text-right tabular-nums">{money(m.spend)}</Td>
                  <Td className="text-right tabular-nums">{money(m.spend / m.leads)}</Td>
                  <Td className="text-right tabular-nums">{money(m.revenue)}</Td>
                  <Td className="text-right tabular-nums">{(m.revenue / m.spend).toFixed(1)}×</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      <Card className="mt-4">
        <CardHeader title="Monthly PDF reports" description="Sent to your inbox on the 2nd of every month" />
        <ul className="mt-3">
          {monthly.slice(0, 11).reverse().slice(0, 5).map((m) => (
            <li key={m.month} className="flex items-center gap-3 border-t px-5 py-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand/10 text-brand"><FileText className="size-4" /></span>
              <div className="flex-1"><p className="text-sm font-medium">{m.month} 2026 performance report</p><p className="text-xs text-muted">{m.leads} leads · {money(m.spend / m.leads)} per lead</p></div>
              <Button variant="ghost" size="sm"><Download /> PDF</Button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
