"use client";

import { MoreHorizontal, Trash2, UserPlus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, Dialog, Dropdown, Field, Input, MenuItem, PageHeader, Select, Table, Td, Th, Tr } from "@/components/ui";
import { useAuth } from "@/lib/auth";

interface Member { id: string; name: string; email: string; role: "Owner" | "Manager" | "Office" | "Technician"; status: "Active" | "Invited"; }

function TeamInner() {
  const { user } = useAuth();
  const router = useRouter();
  const inviting = useSearchParams().get("invite") === "1";
  const [members, setMembers] = useState<Member[]>([
    { id: "me", name: user?.name ?? "You", email: user?.email ?? "", role: "Owner", status: "Active" },
    { id: "m2", name: "Sarah Mitchell", email: "sarah@austinroofingpros.com", role: "Office", status: "Active" },
    { id: "m3", name: "Mike Rodriguez", email: "mike@austinroofingpros.com", role: "Technician", status: "Active" },
    { id: "m4", name: "jordan@austinroofingpros.com", email: "jordan@austinroofingpros.com", role: "Technician", status: "Invited" },
  ]);
  const close = () => router.replace("/team");

  return (
    <>
      <PageHeader title="Team" description="People at your business who can see leads and book jobs." actions={<Button onClick={() => router.replace("/team?invite=1")}><UserPlus /> Invite</Button>} />
      <Card className="overflow-hidden">
        <Table>
          <thead><tr><Th>Member</Th><Th>Role</Th><Th>Status</Th><Th /></tr></thead>
          <tbody>
            {members.map((m) => (
              <Tr key={m.id}>
                <Td><div className="flex items-center gap-3"><Avatar name={m.status === "Invited" ? null : m.name} email={m.email} size={32} /><div><p className="font-medium">{m.name}{m.id === "me" && <span className="ml-2 text-xs text-muted">(you)</span>}</p><p className="text-xs text-muted">{m.email}</p></div></div></Td>
                <Td>{m.role}</Td>
                <Td><Badge tone={m.status === "Active" ? "success" : "warning"} dot>{m.status}</Badge></Td>
                <Td className="text-right">
                  {m.id !== "me" && (
                    <Dropdown trigger={<Button variant="ghost" size="icon" aria-label="Actions"><MoreHorizontal /></Button>}>
                      {m.status === "Invited" && <MenuItem onClick={() => toast.success("Invite resent")}>Resend invite</MenuItem>}
                      <MenuItem icon={Trash2} danger onClick={() => setMembers((ms) => ms.filter((x) => x.id !== m.id))}>Remove</MenuItem>
                    </Dropdown>
                  )}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Dialog
        open={inviting}
        onClose={close}
        title="Invite a teammate"
        description="They'll get an email to create their login."
        footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button type="submit" form="invite">Send invite</Button></>}
      >
        <form
          id="invite"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const email = String(f.get("email"));
            setMembers((ms) => [...ms, { id: crypto.randomUUID(), name: email, email, role: f.get("role") as Member["role"], status: "Invited" }]);
            toast.success(`Invite sent to ${email}`);
            close();
          }}
        >
          <Field label="Email"><Input name="email" type="email" required /></Field>
          <Field label="Role" hint="Technicians only see their own appointments.">
            <Select name="role" defaultValue="Office"><option>Manager</option><option>Office</option><option>Technician</option></Select>
          </Field>
        </form>
      </Dialog>
    </>
  );
}

export default function TeamPage() {
  return <Suspense><TeamInner /></Suspense>;
}
