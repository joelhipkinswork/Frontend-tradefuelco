import { Badge } from "@/components/ui";
import type { LeadStatus } from "@/lib/mock";

const LEAD_TONE = {
  New: "brand",
  Contacted: "info",
  Qualified: "warning",
  Booked: "success",
  Won: "success",
  Lost: "neutral",
} as const;

export const LeadStatusBadge = ({ status }: { status: LeadStatus }) => (
  <Badge tone={LEAD_TONE[status]} dot>
    {status}
  </Badge>
);
