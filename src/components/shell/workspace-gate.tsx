"use client";

import { Building2, CloudOff } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/shell/logo";
import { Button, Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { isTeam, useAuth } from "@/lib/auth";
import { load, openCompany, startSync, useStatus } from "@/lib/store";

export const TRADES = ["Painting", "HVAC", "Electrical", "Plumbing", "Remodeling", "Decks", "Siding", "Restoration", "Cleaning", "Cabinet refinishing", "Other"];

const Center = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-4 py-10"><Logo />{children}</div>
);

/** Loads the business before any screen shows, or helps someone who doesn't have one yet. */
export function WorkspaceGate({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const status = useStatus();
  const [busy, setBusy] = useState(false);
  const pathname = usePathname();
  useEffect(() => { void load(); return startSync(); }, []);

  if (status === "ready") return children;
  if (status === "loading") return <div className="flex h-dvh items-center justify-center"><Logo className="animate-pulse" /></div>;
  if (status === "error") {
    return <Center><Card><EmptyState icon={CloudOff} title="Can't load your business" description="The server didn't answer. Your data is safe." action={<Button onClick={() => load()}>Try again</Button>} /></Card></Center>;
  }

  async function run(path: string, body?: object) {
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>(path, { method: "POST", ...(body && { body: JSON.stringify(body) }) });
      await openCompany(id);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (isTeam(user)) {
    return (
      <Center>
        <Card><EmptyState icon={Building2} title="No clients yet" description="Open a made-up painting company to see every screen filled in. You can add real clients from the Clients page after that." action={<Button loading={busy} onClick={() => run("/crm/clients/sample")}>Open the sample business</Button>} /></Card>
        {pathname !== "/" && <Link href="/" className="text-center text-sm text-muted">Back</Link>}
      </Center>
    );
  }
  return (
    <Center>
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Set up your business</h1>
        <p className="mt-2 text-sm text-muted">Two questions and you are in. If your boss or Trade Fuel invited you, open the link they sent instead.</p>
      </div>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run("/crm/companies", { name: String(f.get("name")), trade: String(f.get("trade")) }); }}>
        <Field label="Business name"><Input name="name" required maxLength={120} autoComplete="organization" className="h-11" /></Field>
        <Field label="Trade"><Select name="trade" className="h-11">{TRADES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Continue</Button>
      </form>
      <button onClick={signOut} className="text-sm text-muted hover:text-fg hover:underline">Sign out</button>
    </Center>
  );
}
