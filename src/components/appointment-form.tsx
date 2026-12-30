"use client";

import { useState } from "react";
import { Button, Field, Input, Select, Sheet } from "@/components/ui";
import { addAppointment, useStore } from "@/lib/store";

export function AppointmentForm({ customerId, onClose }: { customerId?: string; onClose: () => void }) {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  const tomorrow = new Date(Date.now() + 86_400_000);
  const day = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  return (
    <Sheet open onClose={onClose} title="New appointment" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="appointment" loading={busy}>Add to calendar</Button></>}>
      <form
        id="appointment"
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          const id = await addAppointment({
            customerId: String(f.get("customer")),
            service: String(f.get("service")),
            start: new Date(`${f.get("date")}T${f.get("time")}`).toISOString(),
            durationMin: Number(f.get("duration")),
            tech: String(f.get("tech")),
          });
          setBusy(false);
          if (id) onClose();
        }}
      >
        <Field label="Customer">
          <Select name="customer" required defaultValue={customerId ?? ""}>
            <option value="" disabled>Choose…</option>
            {s.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Type"><Select name="service"><option>Walkthrough</option><option>Estimate</option><option>Job</option><option>Follow-up</option></Select></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Date"><Input name="date" type="date" required defaultValue={day} /></Field>
          <Field label="Time"><Input name="time" type="time" required defaultValue="09:00" /></Field>
          <Field label="Length"><Select name="duration" defaultValue="60"><option value="30">30 min</option><option value="60">1 hour</option><option value="90">1.5 hours</option><option value="120">2 hours</option><option value="240">4 hours</option></Select></Field>
        </div>
        <Field label="Who is going"><Input name="tech" placeholder="Name" /></Field>
      </form>
    </Sheet>
  );
}
