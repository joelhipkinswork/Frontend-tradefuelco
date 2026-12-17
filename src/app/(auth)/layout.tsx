"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Logo } from "@/components/shell/logo";
import { useAuth } from "@/lib/auth";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [user, loading, router]);

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} Trade Fuel · tradefuelco.com</p>
      </div>
      <div className="relative hidden overflow-hidden bg-[oklch(0.19_0.02_260)] p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute -top-32 -right-32 size-[520px] rounded-full bg-brand/40 blur-[120px]" />
        <div className="absolute bottom-0 left-0 size-[380px] rounded-full bg-chart-2/25 blur-[120px]" />
        <div className="relative">
          <div className="mb-10 grid max-w-md grid-cols-2 gap-3">
            {[
              ["92", "leads this month"],
              ["$58", "cost per lead"],
              ["31%", "booked rate"],
              ["4.9★", "Google rating"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <p className="text-2xl font-semibold">{v}</p>
                <p className="text-xs text-white/60">{l}</p>
              </div>
            ))}
          </div>
          <h2 className="max-w-md text-3xl font-semibold tracking-tight">Every lead, call and dollar of ad spend — in one place.</h2>
          <p className="mt-3 max-w-md text-sm text-white/60">
            Your Trade Fuel dashboard shows exactly what your marketing brings in, so you can spend less time guessing and more time on the job.
          </p>
        </div>
      </div>
    </div>
  );
}
