"use client";

import { useState } from "react";
import { Button, Field, Input, Select, Sheet, Switch } from "@/components/ui";
import { addJob, useStore } from "@/lib/store";

export function JobForm({ customerId, onClose, onSaved }: { customerId?: string; onClose: () => void; onSaved: (id: string) => void }) {
  const { customers, company } = useStore();
  const [busy, setBusy] = useState(false);
  const [urgent, setUrgent] = useState(false);
  return (
    <Sheet open onClose={onClose} title="Add a job" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="job" loading={busy}>Save job</Button></>}>
      <form
        id="job"
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const address = String(f.get("address")).trim();
          setBusy(true);
          const id = await addJob({ customerId: String(f.get("customer")), title: String(f.get("title")).trim(), service: String(f.get("service")), value: Number(f.get("value")) || 0, urgent, ...(address ? { address } : {}) });
          setBusy(false);
          if (!id) return;
          onClose();
          onSaved(id);
        }}
      >
        <Field label="Customer">
          <Select name="customer" required defaultValue={customerId ?? ""}>
            <option value="" disabled>Choose…</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="What is the job?"><Input name="title" required placeholder="Two bedrooms, walls only" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Service"><Select name="service">{company.services.map((x) => <option key={x}>{x}</option>)}</Select></Field>
          <Field label="Estimated value ($)"><Input name="value" type="number" min={0} step="any" /></Field>
        </div>
        <Field label="Address" hint="Leave empty to use the customer's address."><Input name="address" /></Field>
        <div className="flex items-center justify-between"><span className="text-sm font-medium">In a rush</span><Switch checked={urgent} onChange={setUrgent} label="In a rush" /></div>
      </form>
    </Sheet>
  );
}
