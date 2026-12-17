import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Sparkline } from "@/components/charts";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  delta,
  goodWhenUp = true,
  icon: Icon,
  trend,
  hint,
}: {
  label: string;
  value: string;
  delta?: number;
  goodWhenUp?: boolean;
  icon?: React.ElementType;
  trend?: number[];
  hint?: string;
}) {
  const good = delta === undefined ? null : delta >= 0 === goodWhenUp;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted">{label}</p>
        {Icon && (
          <span className="flex size-7 items-center justify-center rounded-lg bg-surface-2 text-muted">
            <Icon className="size-3.5" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
          {delta !== undefined && (
            <p className="mt-1 flex items-center gap-1 text-xs">
              <span className={cn("inline-flex items-center font-medium", good ? "text-success" : "text-danger")}>
                {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {Math.abs(delta).toFixed(1)}%
              </span>
              <span className="text-muted">{hint ?? "vs previous period"}</span>
            </p>
          )}
        </div>
        {trend && (
          <div className="w-24">
            <Sparkline data={trend} />
          </div>
        )}
      </div>
    </Card>
  );
}
