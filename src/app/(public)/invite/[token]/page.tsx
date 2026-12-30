"use client";

import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useOpen } from "@/components/public-page";
import { Logo } from "@/components/shell/logo";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { api, companyStore } from "@/lib/api";
import { AFTER_SIGN_IN, useAuth } from "@/lib/auth";
import type { PublicInvite } from "@/lib/types";

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const { data, problem } = useOpen<PublicInvite>(`invites/${token}`);
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const comeBack = () => sessionStorage.setItem(AFTER_SIGN_IN, `/invite/${token}`);

  async function join() {
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>("/crm/invites/accept", { method: "POST", body: JSON.stringify({ token }) });
      sessionStorage.removeItem(AFTER_SIGN_IN);
      companyStore.set(id);
      router.replace("/");
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8 pt-10">
      <Logo />
      <Card className="p-8">
        {problem ? <EmptyState icon={UserPlus} title="This invite doesn't work any more" description="It expired or was already used. Ask for a new one." /> : !data || loading ? <Skeleton className="h-40" /> : (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight">Join {data.company}</h1>
            <p className="mt-2 text-sm text-muted">You were invited as {data.role.toLowerCase()} ({data.email}).</p>
            {user ? (
              <div className="mt-6 space-y-3">
                <Button size="lg" className="w-full" loading={busy} onClick={join}>Join as {user.email}</Button>
                <button className="w-full text-sm text-muted hover:text-fg hover:underline" onClick={() => { comeBack(); void signOut(); }}>Use a different account</button>
              </div>
            ) : (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link href="/register" onClick={comeBack}><Button size="lg" className="w-full">Create an account</Button></Link>
                <Link href="/login" onClick={comeBack}><Button size="lg" variant="outline" className="w-full">Sign in</Button></Link>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
