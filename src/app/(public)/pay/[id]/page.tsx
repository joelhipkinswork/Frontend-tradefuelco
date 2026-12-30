"use client";

import { Banknote, CircleCheck, CreditCard, Landmark } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DocLines } from "@/components/doc-editor";
import { PublicPage, useOpen } from "@/components/public-page";
import { Button, Card } from "@/components/ui";
import { openApi } from "@/lib/api";
import { total, type PayMethod, type PublicInvoice } from "@/lib/types";
import { cents, cn, shortDate } from "@/lib/utils";

export default function PayPage() {
  const { id } = useParams<{ id: string }>();
  const { data: inv, setData, problem, reload } = useOpen<PublicInvoice>(`invoices/${id}`);
  const [picked, setMethod] = useState<PayMethod | null>(null);
  const [busy, setBusy] = useState(false);
  // Online payment is a test button until Stripe is connected; the server turns it off in production.
  const options = !inv?.testPayments ? [] : [
    ...(inv.options.card ? [{ m: "Card" as PayMethod, icon: CreditCard, label: "Card" }] : []),
    ...(inv.options.bank ? [{ m: "Bank transfer" as PayMethod, icon: Landmark, label: "Bank transfer" }] : []),
  ];
  const method = picked ?? options[0]?.m;
  const amount = inv ? total(inv) : 0;
  // Stripe's standard US card price; the real fee comes from Stripe once it is connected.
  const fee = method === "Card" && inv?.options.feePaidBy === "customer" ? Math.round((amount * 0.029 + 0.3) * 100) / 100 : 0;

  async function pay() {
    setBusy(true);
    try {
      setData(await openApi<PublicInvoice>(`invoices/${id}/test-pay`, { method }));
    } catch (e) {
      toast.error((e as Error).message);
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicPage business={inv?.business} problem={problem} reload={reload} what="invoice">
      {inv && (
        <Card className="p-6 sm:p-8">
          <p className="text-sm text-muted">Invoice {inv.ref} for {inv.customer}, due {shortDate(inv.due)}</p>
          <h1 className="mt-1 mb-4 text-3xl font-extrabold tracking-tight">{inv.title}</h1>
          <DocLines items={inv.items} taxPct={inv.taxPct} />
          <p className="mt-5 text-sm whitespace-pre-wrap text-muted">{inv.terms}</p>
          {inv.status === "Paid" ? (
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-success/10 p-5"><CircleCheck className="size-6 shrink-0 text-success" /><div><p className="font-semibold">Paid. Thank you.</p><p className="text-sm text-muted">{inv.method}, {shortDate(inv.paidAt!)}</p></div></div>
          ) : (
            <div className="mt-6 space-y-4 border-t pt-6">
              {method && (
                <>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How to pay">
                    {options.map((o) => <button key={o.m} role="radio" aria-checked={method === o.m} onClick={() => setMethod(o.m)} className={cn("flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-semibold", method === o.m && "border-brand bg-brand-soft")}><o.icon className="size-5" /> {o.label}</button>)}
                  </div>
                  {fee > 0 && <p className="flex justify-between text-sm text-muted"><span>Card fee</span><span className="tabular-nums">{cents(fee)}</span></p>}
                  <Button size="lg" className="w-full" loading={busy} onClick={pay}>Test payment of {cents(amount + fee)}</Button>
                  <p className="text-center text-xs text-muted">This is a test. No card is asked for and no money moves.</p>
                </>
              )}
              <p className="flex items-center justify-center gap-2 text-center text-sm text-muted"><Banknote className="size-4 shrink-0" /> {method ? "Paying by cash or check? Give it to the crew." : `To pay, call ${inv.business.name}${inv.business.phone ? ` at ${inv.business.phone}` : ""}, or give a check to the crew.`}</p>
            </div>
          )}
        </Card>
      )}
    </PublicPage>
  );
}
