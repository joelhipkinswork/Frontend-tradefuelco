"use client";

import { Plus, Search, Upload, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CustomerForm } from "@/components/customer-form";
import { Avatar, Button, Card, EmptyState, Input, PageHeader, Table, Td, Th, Tr } from "@/components/ui";
import { parseContacts } from "@/lib/contacts";
import { importCustomers, total, useStore } from "@/lib/store";
import { money, shortDate } from "@/lib/utils";

export default function CustomersPage() {
  const s = useStore();
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const rows = s.customers.filter((c) => Object.values(c).join(" ").toLowerCase().includes(q.toLowerCase()));

  async function load(f?: File) {
    if (!f) return;
    const found = parseContacts(await f.text());
    const added = found.length ? await importCustomers(found.slice(0, 2000)) : 0;
    if (added === null) return;
    if (!found.length) toast.error("No contacts found. Use a CSV with a name column, or a .vcf file.");
    else toast.success(`${added} added, ${found.length - added} already there`);
    if (file.current) file.current.value = "";
  }

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone you have worked for, with their jobs and payments."
        actions={
          <>
            <Button variant="outline" onClick={() => file.current?.click()}><Upload /> Import</Button>
            <input ref={file} type="file" accept=".csv,.vcf,text/csv,text/vcard" hidden onChange={(e) => load(e.target.files?.[0])} />
            <Button onClick={() => setAdding(true)}><Plus /> Add customer</Button>
          </>
        }
      />
      <div className="relative mb-4 max-w-xs">
        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, street…" className="pl-9" />
      </div>
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No customers found" description="Add one, or import a CSV or a contacts file (.vcf) from your phone." />
        ) : (
          <Table>
            <thead><tr><Th>Customer</Th><Th className="hidden md:table-cell">Address</Th><Th className="text-right">Jobs</Th><Th className="text-right">Paid</Th><Th className="text-right">Owes</Th><Th className="hidden text-right sm:table-cell">Since</Th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const inv = s.invoices.filter((i) => i.customerId === c.id);
                const sum = (st: string) => inv.filter((i) => i.status === st).reduce((n, i) => n + total(i), 0);
                return (
                  <Tr key={c.id} className="cursor-pointer" onClick={() => router.push(`/customers/${c.id}`)}>
                    <Td><div className="flex items-center gap-3"><Avatar name={c.name} size={32} /><div><Link href={`/customers/${c.id}`} className="font-medium hover:underline">{c.name}</Link><p className="text-xs text-muted">{c.phone}</p></div></div></Td>
                    <Td className="hidden text-muted md:table-cell">{[c.address, c.city].filter(Boolean).join(", ") || "Not added"}</Td>
                    <Td className="text-right tabular-nums">{s.jobs.filter((j) => j.customerId === c.id).length}</Td>
                    <Td className="text-right tabular-nums">{money(sum("Paid"))}</Td>
                    <Td className="text-right font-medium tabular-nums">{money(sum("Sent"))}</Td>
                    <Td className="hidden text-right text-xs whitespace-nowrap text-muted sm:table-cell">{shortDate(c.createdAt)}</Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      {adding && <CustomerForm onClose={() => setAdding(false)} onSaved={(id) => router.push(`/customers/${id}`)} />}
    </>
  );
}
