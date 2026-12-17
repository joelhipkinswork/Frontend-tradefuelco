import { cn } from "@/lib/utils";

export function Logo({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-fg shadow-sm shadow-brand/30">
        <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden>
          <path d="M13.5 2 5 13.2h5.6L9.8 22l8.7-11.6h-5.7L13.5 2Z" />
        </svg>
      </span>
      {!collapsed && (
        <span className="text-[15px] font-semibold tracking-tight">
          Trade<span className="text-brand">Fuel</span>
        </span>
      )}
    </div>
  );
}
