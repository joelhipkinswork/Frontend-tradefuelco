"use client";

import type { AuthUser, Paginated, UserRole } from "@/lib/types";
import { USER_ROLES } from "@/lib/types";
import { ChevronLeft, ChevronRight, Search, UserCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, EmptyState, Input, PageHeader, Select, Skeleton, Switch, Table, Td, Th, Tr } from "@/components/ui";
import { usersApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { relativeTime } from "@/lib/utils";

const ROLE_TONE = { ADMIN: "brand", STAFF: "info", CLIENT: "neutral" } as const;

/** Live data from identity-service: GET /users, PATCH /users/:id. */
export default function UsersPage() {
  const { user: me } = useAuth();
  const isAdmin = me?.role === "ADMIN";
  const [data, setData] = useState<Paginated<AuthUser> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "">("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setData(await usersApi.list({ page, pageSize: 20, search, role: role || undefined }));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [page, search, role]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function update(id: string, patch: { role?: UserRole; isActive?: boolean }) {
    try {
      const u = await usersApi.update(id, patch);
      setData((d) => d && { ...d, items: d.items.map((x) => (x.id === id ? u : x)) });
      toast.success("User updated");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHeader title="Users" description="Every login on the platform. Admins can change roles and deactivate accounts." />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name or email…" className="pl-9" />
        </div>
        <Select value={role} onChange={(e) => { setRole(e.target.value as UserRole | ""); setPage(1); }} className="w-40">
          <option value="">All roles</option>
          {USER_ROLES.map((r) => <option key={r}>{r}</option>)}
        </Select>
      </div>
      <Card className="overflow-hidden">
        {error ? (
          <EmptyState icon={UserCog} title="Couldn't load users" description={error} action={<Button variant="outline" onClick={load}>Retry</Button>} />
        ) : !data ? (
          <div className="space-y-3 p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : data.items.length === 0 ? (
          <EmptyState icon={UserCog} title="No users found" />
        ) : (
          <Table>
            <thead><tr><Th>User</Th><Th>Role</Th><Th className="hidden md:table-cell">Sign-in</Th><Th className="hidden lg:table-cell">Last login</Th><Th>Active</Th></tr></thead>
            <tbody>
              {data.items.map((u) => (
                <Tr key={u.id}>
                  <Td><div className="flex items-center gap-3"><Avatar name={u.name} email={u.email} src={u.avatarUrl} size={32} /><div><p className="font-medium">{u.name ?? "—"}</p><p className="text-xs text-muted">{u.email}</p></div></div></Td>
                  <Td>
                    {isAdmin && u.id !== me?.id ? (
                      <Select value={u.role} onChange={(e) => update(u.id, { role: e.target.value as UserRole })} className="h-8 w-28 text-xs">
                        {USER_ROLES.map((r) => <option key={r}>{r}</option>)}
                      </Select>
                    ) : (
                      <Badge tone={ROLE_TONE[u.role]}>{u.role}</Badge>
                    )}
                  </Td>
                  <Td className="hidden md:table-cell"><div className="flex gap-1">{u.hasPassword && <Badge>Email</Badge>}{u.googleLinked && <Badge tone="info">Google</Badge>}</div></Td>
                  <Td className="hidden text-xs text-muted lg:table-cell">{u.lastLoginAt ? relativeTime(u.lastLoginAt) : "Never"}</Td>
                  <Td>{isAdmin && u.id !== me?.id ? <Switch checked={u.isActive} onChange={(v) => update(u.id, { isActive: v })} label="Active" /> : <Badge tone={u.isActive ? "success" : "neutral"} dot>{u.isActive ? "Active" : "Disabled"}</Badge>}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        {data && data.total > data.pageSize && (
          <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted">
            <span>{data.total} users · page {page} of {pages}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous"><ChevronLeft /></Button>
              <Button variant="outline" size="icon" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next"><ChevronRight /></Button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
