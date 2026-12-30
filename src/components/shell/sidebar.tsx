"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, Phone } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { visibleNav } from "@/lib/nav";
import { isOverdue, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

export function SidebarNav({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const s = useStore();
  const counts: Record<string, number> = {
    "/leads": s.leads.filter((l) => l.status === "New").length,
    "/inbox": s.threads.filter((t) => t.unread && !t.spam).length,
    "/invoices": s.invoices.filter(isOverdue).length,
  };
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2 scrollbar-thin">
      {visibleNav(user?.role).map((section, i) => (
        <div key={i}>
          {section.title && !collapsed && (
            <p className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wide text-muted/80 uppercase">{section.title}</p>
          )}
          {section.title && collapsed && <div className="mx-auto mb-2 h-px w-6 bg-border" />}
          <ul className="space-y-0.5">
            {section.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition",
                    collapsed && "justify-center px-0",
                    active(item.href) ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
                  )}
                >
                  <item.icon className={cn("size-[18px] shrink-0", active(item.href) && "text-brand")} />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!!counts[item.href] && !collapsed && (
                    <span className="rounded-full bg-brand px-1.5 text-[11px] leading-[18px] font-semibold text-brand-fg">{counts[item.href]}</span>
                  )}
                  {!!counts[item.href] && collapsed && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand" />}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={cn(
        "dark sticky top-0 hidden h-dvh shrink-0 flex-col bg-sidebar text-fg transition-[width] duration-200 lg:flex",
        collapsed ? "w-[68px]" : "w-64",
      )}
    >
      <div className={cn("flex h-16 items-center px-4", collapsed && "justify-center px-0")}>
        <Logo collapsed={collapsed} />
      </div>
      <SidebarNav collapsed={collapsed} />
      <div className="space-y-2 p-3">
        {!collapsed && (
          <div className="rounded-2xl rounded-tr-[36px] bg-brand p-4 text-brand-fg">
            <p className="text-sm font-bold">Questions? Call Joel</p>
            <p className="mt-0.5 text-xs">The person who runs your ads.</p>
            <a href="tel:+19146706978" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 hover:underline">
              <Phone className="size-4" /> 914-670-6978
            </a>
          </div>
        )}
        <button
          onClick={onToggle}
          className={cn(
            "flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-muted transition hover:bg-surface-2 hover:text-fg",
            collapsed && "justify-center px-0",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="size-[18px]" /> : <ChevronsLeft className="size-[18px]" />}
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
