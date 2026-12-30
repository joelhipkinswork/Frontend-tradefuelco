"use client";

import { MoreHorizontal, RefreshCw, Trash2, UserPlus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { InviteLink } from "@/components/invite-link";
import { QuickForm } from "@/components/quick-form";
import { Avatar, Badge, Button, Card, Dropdown, EmptyState, MenuItem, MenuSeparator, PageHeader, Table, Td, Th, Tr } from "@/components/ui";
import { canManage, invite, removeMember, setMemberRole, useStore } from "@/lib/store";
import { MEMBER_ROLES } from "@/lib/types";

function TeamInner() {
  const s = useStore();
  const router = useRouter();
  const allowed = canManage(s);
  const inviting = allowed && useSearchParams().get("invite") === "1";
  const [link, setLink] = useState<{ link: string; emailed: boolean } | null>(null);
  const roles = MEMBER_ROLES.filter((r) => r !== "Owner" || s.role === "Owner");
  const close = () => router.replace("/team");
  const sendInvite = async (email: string, role: string) => { const r = await invite(email, role); if (r) setLink(r); return r; };

  return (
    <>
      <PageHeader title="Team" description="People at your business who can see leads and book jobs. Owners and managers can change the team and settings." actions={allowed && <Button onClick={() => router.replace("/team?invite=1")}><UserPlus /> Invite</Button>} />
      <Card className="overflow-hidden">
        {s.members.length === 0 ? <EmptyState icon={UserPlus} title="Nobody has joined yet" description="Invite the owner to give them their login." /> : (
          <Table>
            <thead><tr><Th>Member</Th><Th>Role</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {s.members.map((m) => (
                <Tr key={m.id}>
                  <Td><div className="flex items-center gap-3"><Avatar name={m.name} email={m.email} size={32} /><div><p className="font-medium">{m.name ?? m.email}{m.you && <span className="ml-2 text-xs text-muted">(you)</span>}</p>{m.name && <p className="text-xs text-muted">{m.email}</p>}</div></div></Td>
                  <Td>{m.role}</Td>
                  <Td><Badge tone={m.status === "Active" ? "success" : "warning"} dot>{m.status}</Badge></Td>
                  <Td className="text-right">
                    {allowed && !m.you && (m.role !== "Owner" || s.role === "Owner") && (
                      <Dropdown trigger={<Button variant="ghost" size="icon" aria-label={`Change ${m.name ?? m.email}`}><MoreHorizontal /></Button>}>
                        {m.status === "Invited" && <MenuItem icon={RefreshCw} onClick={() => sendInvite(m.email, m.role)}>New invite link</MenuItem>}
                        {roles.filter((r) => r !== m.role).map((r) => <MenuItem key={r} onClick={() => setMemberRole(m.id, r)}>Make {r.toLowerCase()}</MenuItem>)}
                        <MenuSeparator />
                        <MenuItem icon={Trash2} danger onClick={async () => { if (await removeMember(m.id)) toast.success(`${m.name ?? m.email} removed`); }}>Remove</MenuItem>
                      </Dropdown>
                    )}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {inviting && <QuickForm title="Invite a teammate" description="They create their own login from the link." submit="Create invite" fields={[{ name: "email", label: "Email", type: "email" }, { name: "role", label: "Role", options: [...roles].reverse() }]} onSave={(v) => sendInvite(v.email!, v.role!)} onClose={close} />}
      {link && <InviteLink {...link} onClose={() => setLink(null)} />}
    </>
  );
}

export default function TeamPage() {
  return <Suspense><TeamInner /></Suspense>;
}
