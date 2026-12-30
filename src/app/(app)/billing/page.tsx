"use client";

import { Check, CreditCard, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { QuickForm } from "@/components/quick-form";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Table, Td, Th, Tr } from "@/components/ui";
import { isTeam, useAuth } from "@/lib/auth";
import { addBill, askTradeFuel, setBill, setPlan, useStore } from "@/lib/store";
import { cents, cn, money, shortDate } from "@/lib/utils";

// Same packages and prices as tradefuelco.com/packages. Change both together. Names match PLANS in shared-types.
const PACKAGES = [
  { name: "Ads management", price: 200, unit: "a week", note: "Plus $200 setup", features: ["Google Ads or Facebook and Instagram ads", "Tracking and call recording", "New ads every month", "A plain monthly report"] },
  { name: "Ads + landing pages", price: 200, unit: "a week", note: "Plus $900 setup", features: ["Everything in Ads management", "Up to 2 landing pages", "Quote form and click-to-call", "Usually live in about 2 weeks"] },
  { name: "Homeowner leads", price: 50, unit: "a lead", note: "Westchester County only", features: ["Calls from our local homeowner sites", "One company per trade and town", "Spam and repeat callers never billed", "No ad spend needed"] },
];

export default function BillingPage() {
  const s = useStore();
  const team = isTeam(useAuth().user);
  const [adding, setAdding] = useState(false);
  const due = s.bills.filter((b) => b.status === "Due").reduce((n, b) => n + b.amount, 0);

  async function ask(name: string) {
    if (await askTradeFuel(`I'd like to talk about the ${name} package.`)) toast.success("Request saved. Trade Fuel can see it now.");
  }

  return (
    <>
      <PageHeader title="Billing" description="Your Trade Fuel plan and what you have been billed." />
      <div className="grid gap-4 md:grid-cols-3">
        {PACKAGES.map((p) => {
          const current = p.name === s.company.plan;
          return (
            <Card key={p.name} className={cn("relative flex flex-col p-6", current && "dark rounded-bl-[64px] border-transparent text-fg")}>
              {current && <Badge tone="brand" className="absolute top-5 right-5">Current plan</Badge>}
              <p className="font-semibold">{p.name}</p>
              <p className="mt-2"><span className="font-wide text-4xl font-extrabold tracking-tight">{money(p.price)}</span><span className="text-sm text-muted"> {p.unit}</span></p>
              <p className="mt-1 text-xs text-muted">{p.note}</p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" /> {f}</li>)}</ul>
              <Button variant={current ? "secondary" : "outline"} className="mt-6 w-full" disabled={current} onClick={() => (team ? setPlan({ plan: p.name }) : ask(p.name))}>{current ? "Your plan" : team ? "Set as this client's plan" : "Talk to us"}</Button>
            </Card>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">Setup is waived when you commit to 3 months. Ad spend is separate and paid by you, straight to Google or Meta.</p>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Bills from Trade Fuel" description={due ? `${cents(due)} to pay. Questions? Call Joel at 914-670-6978.` : "Nothing to pay right now."} className="pb-4" action={team && <Button size="sm" variant="outline" onClick={() => setAdding(true)}><Plus /> Add a bill</Button>} />
        {s.bills.length === 0 ? <EmptyState icon={CreditCard} title="No bills yet" /> : (
          <Table>
            <thead><tr><Th>Bill</Th><Th className="hidden sm:table-cell">For</Th><Th className="text-right">Amount</Th><Th>Status</Th>{team && <Th />}</tr></thead>
            <tbody>
              {s.bills.map((b) => (
                <Tr key={b.id}>
                  <Td><p className="font-medium">{b.ref}</p><p className="text-xs text-muted">{shortDate(b.date)}</p></Td>
                  <Td className="hidden text-muted sm:table-cell">{b.description}</Td>
                  <Td className="text-right tabular-nums">{cents(b.amount)}</Td>
                  <Td><Badge tone={b.status === "Paid" ? "success" : "warning"} dot>{b.status}</Badge></Td>
                  {team && <Td className="text-right"><Button size="sm" variant="ghost" onClick={() => setBill(b.id, b.status === "Paid" ? "Due" : "Paid")}>{b.status === "Paid" ? "Mark unpaid" : "Mark paid"}</Button></Td>}
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {adding && <QuickForm title={`Bill ${s.company.name}`} description="Shown on their Billing page. No email goes out." fields={[{ name: "description", label: "For", value: "Ads management, 4 weeks" }, { name: "amount", label: "Amount ($)", type: "number", step: "0.01", value: 800 }]} onSave={(v) => addBill({ description: v.description!, amount: Number(v.amount) })} onClose={() => setAdding(false)} />}
    </>
  );
}
