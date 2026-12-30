"use client";

import { Bell, Calendar, LogOut, Menu, Monitor, Moon, Search, Settings, Sun, User, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Avatar, Badge, Button, Dropdown, MenuItem, MenuSeparator } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { notices, useStore } from "@/lib/store";
import { cn, relativeTime } from "@/lib/utils";
import { CompanySwitcher } from "./company-switcher";
import { useDateRange, RANGES } from "./date-range";
import { Logo } from "./logo";
import { SidebarNav } from "./sidebar";

export function Topbar({ onSearch }: { onSearch: () => void }) {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { range, setRange } = useDateRange();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const s = useStore();
  const list = notices(s);
  const seenKey = `tf.seen.${s.company.id}`;
  const [seen, setSeen] = useState("");
  useEffect(() => setSeen(localStorage.getItem(seenKey) ?? ""), [seenKey]);
  const unread = list.filter((n) => n.at > seen).length;
  const markRead = () => { const now = new Date().toISOString(); localStorage.setItem(seenKey, now); setSeen(now); };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-bg/80 px-4 backdrop-blur-xl sm:px-6">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu />
        </Button>

        <button
          onClick={onSearch}
          className="flex h-9 w-full min-w-0 max-w-sm items-center gap-2 rounded-full border bg-surface px-3.5 text-sm text-muted transition hover:border-fg/20"
        >
          <Search className="size-4" />
          <span className="min-w-0 flex-1 truncate text-left">Search leads, pages, actions…</span>
          <kbd className="hidden rounded border bg-surface-2 px-1.5 font-mono text-[10px] sm:inline">⌘K</kbd>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <CompanySwitcher />
          <Dropdown
            trigger={
              <Button variant="outline" size="md" className="hidden sm:inline-flex">
                <Calendar /> {RANGES.find((r) => r.value === range)?.label}
              </Button>
            }
          >
            {RANGES.map((r) => (
              <MenuItem key={r.value} onClick={() => setRange(r.value)}>
                <span className={cn("flex-1", range === r.value && "font-semibold text-brand-text")}>{r.label}</span>
              </MenuItem>
            ))}
          </Dropdown>

          <Dropdown
            trigger={
              <Button variant="ghost" size="icon" aria-label="Theme">
                {theme === "dark" ? <Moon /> : theme === "light" ? <Sun /> : <Monitor />}
              </Button>
            }
          >
            <MenuItem icon={Sun} onClick={() => setTheme("light")}>Light</MenuItem>
            <MenuItem icon={Moon} onClick={() => setTheme("dark")}>Dark</MenuItem>
            <MenuItem icon={Monitor} onClick={() => setTheme("system")}>System</MenuItem>
          </Dropdown>

          <Dropdown
            className="w-80 p-0"
            trigger={
              <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                <Bell />
                {unread > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-brand ring-2 ring-bg" />}
              </Button>
            }
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              {unread > 0 ? (
                <button className="text-xs font-medium text-brand-text" onClick={markRead}>
                  Mark all read
                </button>
              ) : (
                <Badge>All caught up</Badge>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">Nothing new in the last two weeks.</li>}
              {list.map((n) => (
                <li key={n.id} className="border-b last:border-0"><Link href={n.href} className="flex gap-3 px-4 py-3 hover:bg-surface-2/60">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.at > seen ? "bg-brand" : "bg-transparent")} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="truncate text-xs text-muted">{n.body}</p>
                    <p className="mt-0.5 text-[11px] text-muted/80">{relativeTime(n.at)}</p>
                  </div>
                </Link></li>
              ))}
            </ul>
          </Dropdown>

          <Dropdown
            trigger={
              <button className="ml-1 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring" aria-label="Account">
                <Avatar name={user?.name} email={user?.email} src={user?.avatarUrl} size={34} />
              </button>
            }
            className="w-60"
          >
            <div className="px-2.5 py-2">
              <p className="truncate text-sm font-medium">{user?.name ?? "Account"}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
            <MenuSeparator />
            <MenuItem icon={User} onClick={() => router.push("/settings")}>Profile</MenuItem>
            <MenuItem icon={Settings} onClick={() => router.push("/settings?tab=notifications")}>Preferences</MenuItem>
            <MenuSeparator />
            <MenuItem icon={LogOut} danger onClick={signOut}>Sign out</MenuItem>
          </Dropdown>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 dark flex w-72 flex-col bg-sidebar text-fg shadow-2xl">
            <div className="flex h-16 items-center justify-between px-4">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <Logo />
              </Link>
              <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X />
              </Button>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
