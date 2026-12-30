"use client";

import { Building2, Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dropdown, MenuItem, MenuSeparator } from "@/components/ui";
import { api } from "@/lib/api";
import { canManage, openCompany, resetSample, useStore } from "@/lib/store";
import type { CompanySummary } from "@/lib/types";

/** Which business is open. Only shown when there is a choice, or for the sample business. */
export function CompanySwitcher() {
  const s = useStore();
  const { company } = s;
  const [mine, setMine] = useState<CompanySummary[]>([]);
  useEffect(() => { api<CompanySummary[]>("/crm/companies").then(setMine).catch(() => {}); }, [company.id]);
  if (mine.length < 2 && !company.isDemo) return null;
  return (
    <Dropdown
      className="max-h-96 w-64 overflow-y-auto"
      trigger={
        <button className="flex max-w-28 items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-brand-text sm:max-w-52">
          <Building2 className="size-3.5 shrink-0" /><span className="truncate">{company.name}</span><ChevronsUpDown className="size-3 shrink-0" />
        </button>
      }
    >
      {company.isDemo && <p className="px-2.5 py-2 text-xs text-muted">This is the sample business. Everything saves, but no email ever goes out.</p>}
      {mine.map((c) => (
        <MenuItem key={c.id} onClick={() => c.id !== company.id && openCompany(c.id)}>
          <span className="flex-1 truncate">{c.name}{c.isDemo && <span className="text-muted"> (sample)</span>}</span>{c.id === company.id && <Check className="size-4" />}
        </MenuItem>
      ))}
      {company.isDemo && canManage(s) && (
        <>
          <MenuSeparator />
          <MenuItem onClick={async () => { if (await resetSample()) toast.success("The sample business is back to how it started"); }}>Start over with fresh samples</MenuItem>
        </>
      )}
    </Dropdown>
  );
}
