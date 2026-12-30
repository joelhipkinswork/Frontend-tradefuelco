"use client";

import { Briefcase, Check, ChevronRight, FileText, MessageSquare, Receipt, Share2, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { todos, useStore, type Todo } from "@/lib/store";
import { cn } from "@/lib/utils";

const ICON: Record<Todo["kind"], React.ElementType> = { Quote: FileText, Invoice: Receipt, Message: MessageSquare, Post: Share2, Review: Star, Job: Briefcase };

/** Everything waiting on the contractor. Each item disappears once it is dealt with. */
export function TodoList({ limit = 5 }: { limit?: number }) {
  const items = todos(useStore());
  const [all, setAll] = useState(false);
  if (!items.length) return <p className="flex items-center gap-2 px-5 py-6 text-sm text-muted"><Check className="size-4 text-success" /> All done. Nothing is waiting on you.</p>;
  return (
    <>
      <ul>
        {(all ? items : items.slice(0, limit)).map((t) => {
          const Icon = ICON[t.kind];
          return (
            <li key={t.id} className="border-t first:border-t-0">
              <Link href={t.href} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-surface-2/60">
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", t.urgent ? "bg-brand text-brand-fg" : "bg-surface-2 text-muted")}><Icon className="size-4" /></span>
                <span className="min-w-0 flex-1 font-medium">{t.title}</span>
                <ChevronRight className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
      {items.length > limit && <button onClick={() => setAll(!all)} className="w-full border-t px-5 py-3 text-left text-xs font-medium text-brand-text hover:underline">{all ? "Show fewer" : `Show all ${items.length}`}</button>}
    </>
  );
}
