"use client";

import { ExternalLink, Gauge, Globe, MousePointerClick, Pencil, Plus, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { QuickForm } from "@/components/quick-form";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { isTeam, useAuth } from "@/lib/auth";
import { askTradeFuel, saveSite, setRequest, useStore } from "@/lib/store";
import type { Site } from "@/lib/types";
import { num, pct, relativeTime } from "@/lib/utils";

export default function WebsitesPage() {
  const s = useStore();
  const team = isTeam(useAuth().user);
  const [ask, setAsk] = useState<string | null>(null);
  const [edit, setEdit] = useState<Site | "new" | null>(null);
  const e = edit === "new" ? undefined : (edit ?? undefined);

  return (
    <>
      <PageHeader
        title="Websites & landing pages"
        description="Pages Trade Fuel built and runs for you."
        actions={<>{team && <Button variant="outline" onClick={() => setEdit("new")}><Plus /> Add a page</Button>}<Button onClick={() => setAsk("")}><Plus /> Request a page</Button></>}
      />
      {s.sites.length === 0 && <Card><EmptyState icon={Globe} title="No pages yet" description="Ask for one and Trade Fuel will get back to you." /></Card>}
      <div className="grid gap-4 md:grid-cols-2">
        {s.sites.map((w) => (
          <Card key={w.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="font-semibold">{w.name}</p><p className="flex items-center gap-1 truncate text-xs text-muted"><Globe className="size-3 shrink-0" /> {w.url}</p></div>
              <Badge tone={w.status === "Live" ? "success" : "neutral"} dot>{w.status}</Badge>
            </div>
            {w.status === "Live" ? (
              <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                <div><p className="flex items-center gap-1 text-xs text-muted"><Users className="size-3" /> Visitors</p><p className="mt-0.5 font-semibold tabular-nums">{num(w.visitors)}</p></div>
                <div><p className="flex items-center gap-1 text-xs text-muted"><MousePointerClick className="size-3" /> Contact you</p><p className="mt-0.5 font-semibold tabular-nums">{pct(w.conversion)}</p></div>
                <div><p className="flex items-center gap-1 text-xs text-muted"><Gauge className="size-3" /> Speed</p><p className="mt-0.5 font-semibold tabular-nums">{w.speed}/100</p></div>
              </div>
            ) : <p className="mt-4 text-sm text-muted">Still being made. You get a preview before it goes live.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {w.status === "Live" && <a href={`https://${w.url}`} target="_blank" rel="noreferrer"><Button variant="outline" size="sm"><ExternalLink /> Visit</Button></a>}
              <Button variant="ghost" size="sm" onClick={() => setAsk(`${w.name}: `)}><Pencil /> Request changes</Button>
              {team && <Button variant="ghost" size="sm" onClick={() => setEdit(w)}>Edit numbers</Button>}
            </div>
          </Card>
        ))}
      </div>

      {s.requests.length > 0 && (
        <Card className="mt-4 pb-2">
          <CardHeader title="Your requests to Trade Fuel" className="pb-3" />
          <ul>
            {s.requests.map((r) => (
              <li key={r.id} className="flex items-center gap-4 border-t px-5 py-3 text-sm">
                <p className="min-w-0 flex-1 whitespace-pre-wrap">{r.text}</p><span className="text-xs whitespace-nowrap text-muted">{relativeTime(r.createdAt)}</span>
                {team ? <Button size="sm" variant="outline" onClick={() => setRequest(r.id, r.status === "Open" ? "Done" : "Open")}>{r.status === "Open" ? "Mark done" : "Reopen"}</Button> : <Badge tone={r.status === "Open" ? "warning" : "success"} dot>{r.status}</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {ask !== null && <QuickForm title="Ask Trade Fuel" submit="Send request" fields={[{ name: "text", label: "What do you need?", type: "area", value: ask }]} onSave={async (v) => { const ok = await askTradeFuel(v.text!); if (ok) toast.success("Request saved. Trade Fuel can see it now."); return ok; }} onClose={() => setAsk(null)} />}
      {edit && (
        <QuickForm
          title={e ? "Edit page" : "Add a page"}
          fields={[
            { name: "name", label: "Name", value: e?.name }, { name: "url", label: "Address", value: e?.url, hint: "Without https://" },
            { name: "type", label: "Type", options: ["Website", "Landing page"], value: e?.type }, { name: "status", label: "Status", options: ["Live", "Draft"], value: e?.status },
            { name: "visitors", label: "Visitors a month", type: "number", value: e?.visitors ?? 0 }, { name: "conversion", label: "Visitors who get in touch (%)", type: "number", step: "0.1", max: 100, value: e?.conversion ?? 0 },
            { name: "speed", label: "Speed score", type: "number", max: 100, value: e?.speed ?? 0 },
          ]}
          onSave={(v) => saveSite({ ...v, visitors: Number(v.visitors), conversion: Number(v.conversion), speed: Number(v.speed) }, e?.id)}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
