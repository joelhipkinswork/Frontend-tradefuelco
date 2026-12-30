"use client";

import { useState } from "react";
import { Button, Field, Input, Sheet, Textarea } from "@/components/ui";
import { addCustomer, updateCustomer } from "@/lib/store";
import type { Customer } from "@/lib/types";

export function CustomerForm({ customer, onClose, onSaved }: { customer?: Customer; onClose: () => void; onSaved?: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open onClose={onClose} title={customer ? "Edit customer" : "Add a customer"} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="customer" loading={busy}>Save</Button></>}>
      <form
        id="customer"
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const v = (k: string) => String(f.get(k) ?? "").trim();
          const data = { name: v("name"), phone: v("phone"), email: v("email"), address: v("address"), city: v("city"), notes: v("notes") };
          setBusy(true);
          const id = await (customer ? updateCustomer(customer.id, data) : addCustomer(data));
          setBusy(false);
          if (!id) return;
          onClose();
          onSaved?.(id);
        }}
      >
        <Field label="Full name"><Input name="name" required defaultValue={customer?.name} /></Field>
        <Field label="Phone"><Input name="phone" type="tel" required defaultValue={customer?.phone} /></Field>
        <Field label="Email"><Input name="email" type="email" defaultValue={customer?.email} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Street address"><Input name="address" defaultValue={customer?.address} /></Field>
          <Field label="Town"><Input name="city" defaultValue={customer?.city} /></Field>
        </div>
        <Field label="Notes"><Textarea name="notes" placeholder="Gate code, pets, how they like to be reached…" defaultValue={customer?.notes} /></Field>
      </form>
    </Sheet>
  );
}
