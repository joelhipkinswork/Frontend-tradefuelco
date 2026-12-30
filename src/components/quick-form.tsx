"use client";

import { useId, useState } from "react";
import { Button, Dialog, Field, Input, Select, Textarea } from "@/components/ui";

export interface QuickField { name: string; label: string; type?: "text" | "number" | "date" | "email" | "area"; options?: readonly string[]; value?: string | number; required?: boolean; hint?: string; step?: string; max?: number }

/** A small form in a dialog. Stays open when saving fails (`onSave` resolves to something falsy). */
export function QuickForm({ title, description, fields, submit = "Save", onSave, onClose }: { title: string; description?: string; fields: QuickField[]; submit?: string; onSave: (v: Record<string, string>) => Promise<unknown>; onClose: () => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onClose={onClose} title={title} description={description} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form={id} loading={busy}>{submit}</Button></>}>
      <form
        id={id}
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          const ok = await onSave(Object.fromEntries(fields.map((x) => [x.name, String(f.get(x.name) ?? "").trim()])));
          setBusy(false);
          if (ok) onClose();
        }}
      >
        {fields.map((x) => {
          const common = { name: x.name, defaultValue: x.value, required: x.required !== false };
          return (
            <div key={x.name} className={x.type === "area" || fields.length < 3 ? "sm:col-span-2" : undefined}>
              <Field label={x.label} hint={x.hint}>
                {x.options ? <Select {...common}>{x.options.map((o) => <option key={o}>{o}</option>)}</Select> : x.type === "area" ? <Textarea rows={4} {...common} /> : <Input type={x.type ?? "text"} {...(x.type === "number" && { min: 0, step: x.step ?? "1", max: x.max })} {...common} />}
              </Field>
            </div>
          );
        })}
      </form>
    </Dialog>
  );
}
