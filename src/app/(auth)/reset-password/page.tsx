"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { Button, Field, Input } from "@/components/ui";
import { authApi } from "@/lib/api";

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (!token) return <p className="text-sm text-muted">This reset link is missing its token. <Link className="text-brand-text" href="/forgot-password">Request a new one</Link>.</p>;

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (f.get("password") !== f.get("confirm")) return toast.error("Passwords don't match");
        setBusy(true);
        try {
          await authApi.reset(token, String(f.get("password")));
          toast.success("Password updated — sign in with your new password");
          router.replace("/login");
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="New password">
        <Input name="password" type="password" minLength={8} required className="h-11" />
      </Field>
      <Field label="Confirm password">
        <Input name="confirm" type="password" minLength={8} required className="h-11" />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={busy}>
        Update password
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">Choose a new password</h1>
      <Suspense>
        <ResetForm />
      </Suspense>
    </>
  );
}
