"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/google-button";
import { Button, Field, Input } from "@/components/ui";
import { authApi } from "@/lib/api";
import { useAuth, useSignupOpen } from "@/lib/auth";

export default function LoginPage() {
  const open = useSignupOpen();
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      signIn(await authApi.login(String(f.get("email")), String(f.get("password"))));
    } catch (err) {
      toast.error((err as Error).message || "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Sign in to see your leads, calls and campaign results.</p>
      <GoogleButton
        onCredential={async (idToken) => {
          try {
            signIn(await authApi.google(idToken));
          } catch (err) {
            toast.error((err as Error).message);
          }
        }}
      />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" required placeholder="you@company.com" className="h-11" />
        </Field>
        <div>
          <div className="mb-1.5 flex justify-between">
            <span className="text-xs font-medium text-fg/80">Password</span>
            <Link href="/forgot-password" className="text-xs font-medium text-brand-text hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input name="password" type="password" autoComplete="current-password" required className="h-11" />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Sign in
        </Button>
      </form>
      {open !== false && (
        <p className="mt-6 text-center text-sm text-muted">
          New to Trade Fuel?{" "}
          <Link href="/register" className="font-medium text-brand-text hover:underline">
            Create an account
          </Link>
        </p>
      )}
    </>
  );
}
