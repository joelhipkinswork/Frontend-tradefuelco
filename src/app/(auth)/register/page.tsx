"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/google-button";
import { Button, Field, Input } from "@/components/ui";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      signIn(await authApi.register(String(f.get("email")), String(f.get("password")), String(f.get("name")) || undefined));
      toast.success("Account created");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Use the email your Trade Fuel strategist has on file.</p>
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
        <Field label="Full name">
          <Input name="name" autoComplete="name" placeholder="Tom Bradley" className="h-11" />
        </Field>
        <Field label="Work email">
          <Input name="email" type="email" autoComplete="email" required className="h-11" />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input name="password" type="password" autoComplete="new-password" minLength={8} required className="h-11" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
