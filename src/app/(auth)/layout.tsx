"use client";

import { MessageSquare, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Logo, Mark } from "@/components/shell/logo";
import { AFTER_SIGN_IN, useAuth } from "@/lib/auth";

const EXAMPLES = [
  { icon: Phone, title: "New call", detail: "Panel upgrade, Bronxville" },
  { icon: Phone, title: "New call", detail: "Furnace repair, Rye" },
  { icon: MessageSquare, title: "New request", detail: "Paint 3 rooms, Larchmont" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (loading || !user) return;
    const next = sessionStorage.getItem(AFTER_SIGN_IN);
    sessionStorage.removeItem(AFTER_SIGN_IN);
    router.replace(next?.startsWith("/invite/") ? next : "/");
  }, [user, loading, router]);

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-muted">© {new Date().getFullYear()} Trade Fuel · tradefuelco.com</p>
      </div>
      <div className="hidden p-4 lg:block">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] rounded-tr-[130px] bg-brand p-12 text-brand-fg">
          <Mark className="absolute -top-6 -right-4 size-[420px] text-white/15" />
          <h2 className="relative max-w-lg text-5xl leading-[1.02] font-extrabold tracking-tight text-white xl:text-6xl">More booked jobs for local service pros.</h2>
          <div className="relative max-w-md">
            <ul className="space-y-3">
              {EXAMPLES.map((e) => (
                <li key={e.detail} className="flex items-center gap-4 rounded-[18px] bg-white p-4 text-[#15181d]">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#15181d] text-white">
                    <e.icon className="size-4" />
                  </span>
                  <div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-sm text-[#5c626b]">{e.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-medium">Example of how leads show up</p>
          </div>
        </div>
      </div>
    </div>
  );
}
