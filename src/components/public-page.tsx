"use client";

import { FileQuestion, Phone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { ApiError, openApi } from "@/lib/api";

/** Loads what a link points to. `missing` = the link is wrong, or it isn't sent yet. */
export function useOpen<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState<"missing" | "offline" | null>(null);
  const reload = useCallback(() => {
    setProblem(null);
    openApi<T>(path).then(setData).catch((e) => setProblem(e instanceof ApiError && e.status === 404 ? "missing" : "offline"));
  }, [path]);
  useEffect(reload, [reload]);
  return { data, setData, problem, reload };
}

/** What the homeowner sees around a quote or invoice: the contractor's name, not Trade Fuel's. */
export function PublicPage({ business, problem, reload, what, children }: { business?: { name: string; phone: string }; problem: "missing" | "offline" | null; reload: () => void; what: string; children: React.ReactNode }) {
  if (problem === "missing") return <Card><EmptyState icon={FileQuestion} title={`This ${what} isn't available`} description="Ask the business for a new link." /></Card>;
  if (problem) return <Card><EmptyState icon={FileQuestion} title="This page didn't load" description="Check your connection and try again." action={<Button onClick={reload}>Try again</Button>} /></Card>;
  if (!business) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-96" /></div>;
  return (
    <>
      <header className="mb-6 flex items-center justify-between gap-4">
        <p className="font-wide text-lg font-extrabold">{business.name}</p>
        {business.phone && <a href={`tel:${business.phone}`} className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap"><Phone className="size-4" /> {business.phone}</a>}
      </header>
      {children}
      <p className="mt-6 text-center text-xs text-muted">Powered by Trade Fuel.</p>
    </>
  );
}
