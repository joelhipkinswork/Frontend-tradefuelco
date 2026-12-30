"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CommandMenu } from "@/components/shell/command-menu";
import { DateRangeProvider } from "@/components/shell/date-range";
import { Logo } from "@/components/shell/logo";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { WorkspaceGate } from "@/components/shell/workspace-gate";
import { useAuth } from "@/lib/auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => setCollapsed(localStorage.getItem("tf.sidebar") === "collapsed"), []);
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (loading || !user) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Logo className="animate-pulse" />
      </div>
    );
  }

  const toggle = () =>
    setCollapsed((c) => {
      localStorage.setItem("tf.sidebar", c ? "expanded" : "collapsed");
      return !c;
    });

  return (
    <WorkspaceGate><DateRangeProvider>
      <div className="flex min-h-dvh">
        <Sidebar collapsed={collapsed} onToggle={toggle} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onSearch={() => setCmdOpen(true)} />
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
      <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} />
    </DateRangeProvider></WorkspaceGate>
  );
}
