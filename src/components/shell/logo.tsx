import { cn } from "@/lib/utils";

/** The wrench-flame mark from tradefuelco.com. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="-4 -8 128 128" className={className} fill="currentColor" aria-hidden>
      <path d="M45 106V82C27 76 16 61 18 43 20 28 35 22 33 3c13 9 17 21 15 34v10l12 7 12-7V33C70 17 78 5 95-4c-5 18 9 28 9 48 0 18-12 33-29 38v24q0 10-10 10H55q-10 0-10-10z" />
    </svg>
  );
}

export function Logo({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Mark className="size-8 shrink-0 text-brand" />
      {collapsed ? <span className="sr-only">Trade Fuel</span> : <span className="font-wide text-lg font-extrabold tracking-tight">Trade Fuel</span>}
    </div>
  );
}
