"use client";

import { ChevronLeft, ChevronRight, Clock, MapPin, Plus, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, CardHeader, PageHeader, Segmented } from "@/components/ui";
import { AppointmentForm } from "@/components/appointment-form";
import { confirmAppointment, removeAppointment, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const HOURS = Array.from({ length: 11 }, (_, i) => i + 7); // 7am–5pm
const startOfWeek = (d: Date) => {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
  return s;
};
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const TONE = { Confirmed: "success", Pending: "warning", Completed: "neutral" } as const;

export default function AppointmentsPage() {
  const { appointments } = useStore();
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<"week" | "list">("week");
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const days = Array.from({ length: 7 }, (_, i) => new Date(week.getTime() + i * 86_400_000));
  const today = new Date();

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Estimates, walkthroughs and jobs on your calendar."
        actions={
          <>
            <Segmented value={view} onChange={setView} options={[{ value: "week", label: "Week" }, { value: "list", label: "List" }]} />
            <Button onClick={() => setAdding(true)}><Plus /> New appointment</Button>
          </>
        }
      />

      {view === "week" ? (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <p className="text-sm font-semibold">
              {days[0]!.toLocaleDateString("en-US", { month: "long", day: "numeric" })} – {days[6]!.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setWeek(startOfWeek(new Date()))}>Today</Button>
              <Button variant="ghost" size="icon" onClick={() => setWeek(new Date(week.getTime() - 7 * 86_400_000))} aria-label="Previous week"><ChevronLeft /></Button>
              <Button variant="ghost" size="icon" onClick={() => setWeek(new Date(week.getTime() + 7 * 86_400_000))} aria-label="Next week"><ChevronRight /></Button>
            </div>
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            <div className="grid min-w-[860px] grid-cols-[56px_repeat(7,1fr)]">
              <div />
              {days.map((d) => (
                <div key={d.toISOString()} className="border-l px-2 py-2.5 text-center">
                  <p className="text-[11px] text-muted uppercase">{d.toLocaleDateString("en-US", { weekday: "short" })}</p>
                  <p className={cn("mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm font-semibold", sameDay(d, today) && "bg-brand text-brand-fg")}>{d.getDate()}</p>
                </div>
              ))}
              {HOURS.map((h) => (
                <div key={h} className="contents">
                  <div className="h-16 border-t pt-1 pr-2 text-right text-[11px] text-muted">{h > 12 ? h - 12 : h}{h >= 12 ? "pm" : "am"}</div>
                  {days.map((d) => {
                    const appts = appointments.filter((a) => {
                      const s = new Date(a.start);
                      return sameDay(s, d) && s.getHours() === h;
                    });
                    return (
                      <div key={d.toISOString()} className="relative h-16 border-t border-l">
                        {appts.map((a) => (
                          <div
                            key={a.id}
                            className={cn(
                              "absolute inset-x-1 top-1 z-10 overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-[11px] leading-tight",
                              a.status === "Completed" ? "border-muted bg-surface-2 text-muted" : a.status === "Pending" ? "border-warning bg-warning/12" : "border-brand bg-brand/10",
                            )}
                            style={{ height: `${(a.durationMin / 60) * 64 - 8}px` }}
                            title={`${a.service} · ${a.customer}`}
                          >
                            <p className="truncate font-semibold">{a.service}</p>
                            <p className="truncate opacity-80">{a.customer}</p>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader title="All appointments" />
          <ul className="mt-3">
            {[...appointments].sort((a, b) => a.start.localeCompare(b.start)).map((a) => {
              const d = new Date(a.start);
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-4 border-t px-5 py-3.5">
                  <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-surface-2 leading-none">
                    <span className="text-[10px] text-muted uppercase">{d.toLocaleDateString("en-US", { month: "short" })}</span>
                    <span className="font-semibold">{d.getDate()}</span>
                  </div>
                  <div className="min-w-48 flex-1">
                    <p className="text-sm font-medium">{a.service}, {a.customer}</p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} · {a.durationMin} min</span>
                      {a.address && <span className="inline-flex items-center gap-1"><MapPin className="size-3" /> {a.address}</span>}
                      {a.tech && <span className="inline-flex items-center gap-1"><User className="size-3" /> {a.tech}</span>}
                    </p>
                  </div>
                  {a.status === "Pending" && <Button size="sm" variant="outline" onClick={() => confirmAppointment(a.id)}>Confirm</Button>}
                  {a.status !== "Completed" && <Button size="sm" variant="ghost" onClick={async () => { if (await removeAppointment(a.id)) toast.success("Appointment removed", { description: `Let ${a.customer} know. No message goes out by itself.` }); }}>{a.status === "Pending" ? "Decline" : "Cancel"}</Button>}
                  <Badge tone={TONE[a.status]} dot>{a.status}</Badge>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {adding && <AppointmentForm onClose={() => setAdding(false)} />}
    </>
  );
}
