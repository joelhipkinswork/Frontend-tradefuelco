import { Badge } from "@/components/ui";
import type { LeadStatus } from "@/lib/types";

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

type Tone = React.ComponentProps<typeof Badge>["tone"];
const TONES: Record<string, Tone> = {
  Request: "brand", Qualifying: "info", Quoted: "warning", Approved: "success", "In progress": "info", Done: "success", Lost: "neutral",
  Draft: "neutral", Sent: "info", Viewed: "warning", Accepted: "success", Declined: "danger", Paid: "success", Overdue: "danger",
  "Needs approval": "warning", Scheduled: "info", Posted: "success", Published: "success",
};
export const StatusBadge = ({ status }: { status: string }) => (
  <Badge tone={TONES[status] ?? "neutral"} dot>
    {status}
  </Badge>
);
