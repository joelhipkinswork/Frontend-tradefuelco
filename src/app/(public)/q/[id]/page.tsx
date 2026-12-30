"use client";

import { CircleCheck } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DocLines } from "@/components/doc-editor";
import { PublicPage, useOpen } from "@/components/public-page";
import { Button, Card, Field, Input } from "@/components/ui";
import { openApi, tokenStore } from "@/lib/api";
import type { PublicQuote } from "@/lib/types";
import { shortDate } from "@/lib/utils";

export default function QuotePage() {
  const { id } = useParams<{ id: string }>();
  const { data: q, setData, problem, reload } = useOpen<PublicQuote>(`quotes/${id}`);
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const status = q?.status;
  // The contractor checking their own link (signed in on this browser) doesn't count as the homeowner opening it.
  useEffect(() => { if (status === "Sent" && !tokenStore.refreshToken()) void openApi(`quotes/${id}/view`, {}).catch(() => {}); }, [status, id]);

  async function answer(path: "accept" | "decline", body: object) {
    setBusy(true);
    try {
      setData(await openApi<PublicQuote>(`quotes/${id}/${path}`, body));
    } catch (e) {
      toast.error((e as Error).message);
      reload(); // it may have been answered in another tab
    } finally {
      setBusy(false);
    }
  }

  return (
    <PublicPage business={q?.business} problem={problem} reload={reload} what="quote">
      {q && (
        <Card className="p-6 sm:p-8">
          <p className="text-sm text-muted">Quote for {q.customer}, {shortDate(q.date)}</p>
          <h1 className="mt-1 mb-4 text-3xl font-extrabold tracking-tight">{q.title}</h1>
          <DocLines items={q.items} taxPct={q.taxPct} />
          <p className="mt-5 text-sm whitespace-pre-wrap text-muted">{q.terms}</p>

          {q.status === "Accepted" ? (
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-success/10 p-5"><CircleCheck className="size-6 shrink-0 text-success" /><div><p className="font-semibold">Quote accepted</p><p className="text-sm text-muted">Signed by {q.signedName} on {new Date(q.signedAt!).toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}. {q.business.name} can see this now.</p></div></div>
          ) : q.status === "Declined" ? (
            <p className="mt-6 rounded-2xl bg-surface-2 p-5 text-sm">You declined this quote. Call us if you change your mind.</p>
          ) : (
            <form className="mt-6 space-y-4 border-t pt-6" onSubmit={(e) => { e.preventDefault(); void answer("accept", { name: name.trim() }); }}>
              <Field label="Type your full name to sign"><Input value={name} onChange={(e) => setName(e.target.value)} required minLength={3} maxLength={120} autoComplete="name" className="h-12 text-lg" /></Field>
              <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-[var(--brand)]" /> I accept this quote and its terms.</label>
              <Button type="submit" size="lg" className="w-full" loading={busy} disabled={!agree || name.trim().length < 3}>Accept quote</Button>
              <button type="button" disabled={busy} onClick={() => answer("decline", {})} className="w-full text-sm text-muted hover:text-fg hover:underline">No thanks</button>
            </form>
          )}
        </Card>
      )}
    </PublicPage>
  );
}
