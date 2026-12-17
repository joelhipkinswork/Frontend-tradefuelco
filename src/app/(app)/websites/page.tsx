"use client";

import { ExternalLink, Gauge, Globe, MousePointerClick, Pencil, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, PageHeader, Progress } from "@/components/ui";
import { websites } from "@/lib/mock";
import { num, pct } from "@/lib/utils";

export default function WebsitesPage() {
  return (
    <>
      <PageHeader
        title="Websites & landing pages"
        description="Pages Trade Fuel built and hosts for you."
        actions={<Button onClick={() => toast("Request sent", { description: "Your strategist will reach out about the new page." })}><Plus /> Request a page</Button>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {websites.map((w) => (
          <Card key={w.id} className="overflow-hidden">
            <div className="relative h-36 border-b bg-gradient-to-br from-brand/15 via-surface-2 to-chart-2/10">
              <div className="absolute inset-x-6 top-6 bottom-0 rounded-t-xl border border-b-0 bg-surface shadow-sm">
                <div className="flex gap-1.5 border-b px-3 py-2">
                  {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-border" />)}
                  <span className="ml-2 truncate text-[10px] text-muted">{w.url}</span>
                </div>
                <div className="space-y-2 p-3">
                  <div className="h-2.5 w-2/3 rounded bg-surface-2" />
                  <div className="h-2 w-1/2 rounded bg-surface-2" />
                  <div className="h-5 w-20 rounded bg-brand/70" />
                </div>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{w.name}</p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted"><Globe className="size-3" /> {w.url}</p>
                </div>
                <Badge tone={w.status === "Live" ? "success" : "neutral"} dot>{w.status}</Badge>
              </div>
              {w.status === "Live" ? (
                <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div><p className="flex items-center gap-1 text-xs text-muted"><Users className="size-3" /> Visitors</p><p className="mt-0.5 font-semibold tabular-nums">{num(w.visitors)}</p></div>
                  <div><p className="flex items-center gap-1 text-xs text-muted"><MousePointerClick className="size-3" /> Conversion</p><p className="mt-0.5 font-semibold tabular-nums">{pct(w.conversion)}</p></div>
                  <div><p className="flex items-center gap-1 text-xs text-muted"><Gauge className="size-3" /> Speed</p><p className="mt-0.5 font-semibold tabular-nums">{w.speed}/100</p><Progress value={w.speed} tone="success" className="mt-1" /></div>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted">In design — we&apos;ll send a preview link for your approval.</p>
              )}
              <div className="mt-4 flex gap-2">
                <a href={`https://${w.url}`} target="_blank" rel="noreferrer"><Button variant="outline" size="sm"><ExternalLink /> Visit</Button></a>
                <Button variant="ghost" size="sm" onClick={() => toast("Edit request sent")}><Pencil /> Request changes</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
