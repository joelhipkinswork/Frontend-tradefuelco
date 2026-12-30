"use client";

import { Command } from "cmdk";
import { LogOut, Moon, Plus, Sun, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { visibleNav } from "@/lib/nav";

export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const { leads, customers } = useStore();
  const { setTheme } = useTheme();
  const { user, signOut } = useAuth();
  const go = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  const item = "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-fg data-[selected=true]:bg-surface-2";
  const group = "px-1 py-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:uppercase";

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command menu"
      overlayClassName="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px]"
      contentClassName="fixed top-[15vh] left-1/2 z-50 w-[min(560px,calc(100%-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border bg-surface shadow-2xl"
    >
      <Command.Input placeholder="Type a command or search…" className="h-12 w-full border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted" />
      <Command.List className="max-h-[360px] overflow-y-auto p-1 scrollbar-thin">
        <Command.Empty className="py-10 text-center text-sm text-muted">No results.</Command.Empty>
        <Command.Group heading="Quick actions" className={group}>
          <Command.Item className={item} onSelect={() => go(() => router.push("/leads?new=1"))}>
            <Plus className="size-4 text-muted" /> Add a lead
          </Command.Item>
          <Command.Item className={item} onSelect={() => go(() => router.push("/quotes?new=1"))}>
            <Plus className="size-4 text-muted" /> New quote
          </Command.Item>
          <Command.Item className={item} onSelect={() => go(() => router.push("/invoices?new=1"))}>
            <Plus className="size-4 text-muted" /> New invoice
          </Command.Item>
          <Command.Item className={item} onSelect={() => go(() => router.push("/team?invite=1"))}>
            <UserRound className="size-4 text-muted" /> Invite a teammate
          </Command.Item>
        </Command.Group>
        <Command.Group heading="Go to" className={group}>
          {visibleNav(user?.role).flatMap((s) =>
            s.items.map((i) => (
              <Command.Item key={i.href} className={item} onSelect={() => go(() => router.push(i.href))}>
                <i.icon className="size-4 text-muted" /> {i.label}
              </Command.Item>
            )),
          )}
        </Command.Group>
        <Command.Group heading="Customers" className={group}>
          {customers.map((c) => (
            <Command.Item key={c.id} value={`customer ${c.name} ${c.phone} ${c.city}`} className={item} onSelect={() => go(() => router.push(`/customers/${c.id}`))}>
              <UserRound className="size-4 text-muted" /> {c.name}
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Recent leads" className={group}>
          {leads.slice(0, 8).map((l) => (
            <Command.Item key={l.id} value={`${l.name} ${l.service} ${l.city}`} className={item} onSelect={() => go(() => router.push(`/leads?id=${l.id}`))}>
              <span className="size-4 text-center text-xs text-muted">#</span>
              <span className="flex-1">{l.name}</span>
              <span className="text-xs text-muted">{l.service}</span>
            </Command.Item>
          ))}
        </Command.Group>
        <Command.Group heading="Preferences" className={group}>
          <Command.Item className={item} onSelect={() => go(() => setTheme("light"))}>
            <Sun className="size-4 text-muted" /> Light theme
          </Command.Item>
          <Command.Item className={item} onSelect={() => go(() => setTheme("dark"))}>
            <Moon className="size-4 text-muted" /> Dark theme
          </Command.Item>
          <Command.Item className={item} onSelect={() => go(signOut)}>
            <LogOut className="size-4 text-muted" /> Sign out
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
