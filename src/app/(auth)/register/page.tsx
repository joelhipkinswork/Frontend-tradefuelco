"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { GoogleButton } from "@/components/google-button";
import { Button, Field, Input } from "@/components/ui";
import { authApi } from "@/lib/api";
import { AFTER_SIGN_IN, useAuth, useSignupOpen } from "@/lib/auth";

export default function RegisterPage() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const open = useSignupOpen();
  const invited = typeof window !== "undefined" && sessionStorage.getItem(AFTER_SIGN_IN)?.startsWith("/invite/");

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

  if (open === false && !invited) {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">Accounts are by invite</h1>
        <p className="mt-1.5 mb-8 text-sm text-muted">
          Trade Fuel sets up your dashboard and emails you an invite. Open the link in that email to create your account.
          Not a client yet? See our packages at tradefuelco.com.
        </p>
        <Link href="/login"><Button size="lg" className="w-full">Sign in</Button></Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">Use the email you gave Joel when you signed up.</p>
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
        <Link href="/login" className="font-medium text-brand-text hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
