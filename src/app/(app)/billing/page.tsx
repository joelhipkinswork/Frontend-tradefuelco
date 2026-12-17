"use client";

import { Check, CreditCard, Download } from "lucide-react";
import { Badge, Button, Card, CardHeader, PageHeader, Table, Td, Th, Tr } from "@/components/ui";
import { invoices } from "@/lib/mock";
import { cn, money } from "@/lib/utils";

const PLANS = [
  { name: "Starter", price: 1497, features: ["Google Ads management", "1 landing page", "Lead inbox & call tracking", "Monthly report"] },
  { name: "Growth", price: 2497, features: ["Everything in Starter", "Meta Ads + Local Services Ads", "3 landing pages", "Review requests", "Bi-weekly strategy call"], current: true },
  { name: "Scale", price: 3997, features: ["Everything in Growth", "Full website + SEO", "Unlimited landing pages", "Dedicated strategist", "Weekly strategy call"] },
];

export default function BillingPage() {
  return (
    <>
      <PageHeader title="Billing" description="Your Trade Fuel plan, payment method and invoices." />
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.name} className={cn("relative flex flex-col p-6", p.current && "border-brand ring-4 ring-brand/10")}>
            {p.current && <Badge tone="brand" className="absolute top-5 right-5">Current plan</Badge>}
            <p className="font-semibold">{p.name}</p>
            <p className="mt-2"><span className="text-3xl font-semibold tracking-tight">{money(p.price)}</span><span className="text-sm text-muted"> /mo</span></p>
            <p className="mt-1 text-xs text-muted">Management fee · ad spend billed separately</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm">
              {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" /> {f}</li>)}
            </ul>
            <Button variant={p.current ? "secondary" : "outline"} className="mt-6 w-full" disabled={p.current}>{p.current ? "Your plan" : "Talk to us"}</Button>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Payment method" />
          <div className="m-5 rounded-xl bg-gradient-to-br from-[oklch(0.25_0.02_260)] to-[oklch(0.35_0.03_260)] p-5 text-white shadow-lg">
            <div className="flex justify-between"><CreditCard className="size-6 opacity-80" /><span className="text-xs font-semibold tracking-widest">VISA</span></div>
            <p className="mt-6 font-mono tracking-widest">•••• •••• •••• 4242</p>
            <p className="mt-1 text-xs opacity-70">Expires 08/28</p>
          </div>
          <div className="px-5 pb-5"><Button variant="outline" className="w-full">Update card</Button></div>
        </Card>
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader title="Invoices" className="pb-4" />
          <Table>
            <thead><tr><Th>Invoice</Th><Th className="hidden sm:table-cell">Description</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {invoices.map((i) => (
                <Tr key={i.id}>
                  <Td><p className="font-medium">{i.id}</p><p className="text-xs text-muted">{new Date(i.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p></Td>
                  <Td className="hidden text-muted sm:table-cell">{i.description}</Td>
                  <Td className="text-right tabular-nums">{money(i.amount)}</Td>
                  <Td><Badge tone={i.status === "Paid" ? "success" : "warning"} dot>{i.status}</Badge></Td>
                  <Td className="text-right">{i.status === "Due" ? <Button size="sm">Pay now</Button> : <Button variant="ghost" size="icon" aria-label="Download"><Download /></Button>}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </>
  );
}
