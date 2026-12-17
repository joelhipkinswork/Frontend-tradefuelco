"use client";

import { LogOut, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, PageHeader, Select, Switch, Tabs } from "@/components/ui";
import { authApi, usersApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Tab = "profile" | "business" | "notifications" | "security";

function Row({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 border-t px-5 py-4 first:border-t-0">
      <div><p className="text-sm font-medium">{title}</p>{description && <p className="mt-0.5 text-xs text-muted">{description}</p>}</div>
      {children}
    </div>
  );
}

function SettingsInner() {
  const { user, setUser, signOut } = useAuth();
  const router = useRouter();
  const tab = (useSearchParams().get("tab") as Tab) ?? "profile";
  const [saving, setSaving] = useState(false);
  const [notif, setNotif] = useState({ leadSms: true, leadEmail: true, missedCall: true, weekly: true, reviews: false });

  if (!user) return null;

  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, business details and preferences." />
      <Tabs
        value={tab}
        onChange={(t) => router.replace(`/settings?tab=${t}`)}
        tabs={[{ value: "profile", label: "Profile" }, { value: "business", label: "Business" }, { value: "notifications", label: "Notifications" }, { value: "security", label: "Security" }]}
      />
      <div className="mt-6 max-w-3xl space-y-4">
        {tab === "profile" && (
          <Card>
            <CardHeader title="Your profile" description="Shown to your team and your Trade Fuel strategist." />
            <form
              className="space-y-4 p-5"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const avatarUrl = String(f.get("avatarUrl") || "");
                setSaving(true);
                try {
                  setUser(await usersApi.updateMe({ name: String(f.get("name")), ...(avatarUrl ? { avatarUrl } : {}) }));
                  toast.success("Profile saved");
                } catch (err) {
                  toast.error((err as Error).message);
                } finally {
                  setSaving(false);
                }
              }}
            >
              <div className="flex items-center gap-4">
                <Avatar name={user.name} email={user.email} src={user.avatarUrl} size={56} />
                <div><p className="font-medium">{user.name ?? user.email}</p><p className="text-xs text-muted">Member since {new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p></div>
                <Badge tone="brand" className="ml-auto">{user.role}</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><Input name="name" defaultValue={user.name ?? ""} /></Field>
                <Field label="Email" hint="Contact support to change your email."><Input value={user.email} disabled /></Field>
              </div>
              <Field label="Avatar URL" hint="HTTPS image link."><Input name="avatarUrl" type="url" defaultValue={user.avatarUrl ?? ""} placeholder="https://…" /></Field>
              <div className="flex justify-end"><Button type="submit" loading={saving}>Save changes</Button></div>
            </form>
          </Card>
        )}

        {tab === "business" && (
          <Card>
            <CardHeader title="Business details" description="Used on your landing pages, ads and review requests." />
            <form className="grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); toast.success("Business details saved"); }}>
              <Field label="Business name"><Input defaultValue="Austin Roofing Pros" /></Field>
              <Field label="Trade"><Select defaultValue="Roofing"><option>Roofing</option><option>HVAC</option><option>Plumbing</option><option>Remodeling</option><option>Solar</option><option>Concrete</option></Select></Field>
              <Field label="Main phone"><Input type="tel" defaultValue="(512) 555-0142" /></Field>
              <Field label="Website"><Input defaultValue="austinroofingpros.com" /></Field>
              <Field label="Service area" hint="Cities or ZIP codes you serve."><Input defaultValue="Austin, Round Rock, Cedar Park, Georgetown" /></Field>
              <Field label="Business hours"><Input defaultValue="Mon–Fri 7am–6pm, Sat 8am–12pm" /></Field>
              <div className="flex justify-end sm:col-span-2"><Button type="submit">Save</Button></div>
            </form>
          </Card>
        )}

        {tab === "notifications" && (
          <Card>
            <CardHeader title="Notifications" description="Choose how we tell you about new activity." className="pb-3" />
            <Row title="New lead — text message" description="Get an SMS the moment a lead comes in."><Switch checked={notif.leadSms} onChange={(v) => setNotif({ ...notif, leadSms: v })} label="New lead SMS" /></Row>
            <Row title="New lead — email"><Switch checked={notif.leadEmail} onChange={(v) => setNotif({ ...notif, leadEmail: v })} label="New lead email" /></Row>
            <Row title="Missed calls" description="Alert when a tracked call goes unanswered."><Switch checked={notif.missedCall} onChange={(v) => setNotif({ ...notif, missedCall: v })} label="Missed calls" /></Row>
            <Row title="New reviews"><Switch checked={notif.reviews} onChange={(v) => setNotif({ ...notif, reviews: v })} label="New reviews" /></Row>
            <Row title="Weekly summary email" description="Every Monday at 8am."><Switch checked={notif.weekly} onChange={(v) => setNotif({ ...notif, weekly: v })} label="Weekly summary" /></Row>
          </Card>
        )}

        {tab === "security" && (
          <>
            <Card>
              <CardHeader title={user.hasPassword ? "Change password" : "Set a password"} description={user.hasPassword ? undefined : "You sign in with Google. Add a password to also sign in with email."} />
              <form
                className="grid gap-4 p-5 sm:grid-cols-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const f = new FormData(form);
                  setSaving(true);
                  try {
                    await authApi.changePassword(String(f.get("new")), user.hasPassword ? String(f.get("current")) : undefined);
                    toast.success("Password updated");
                    form.reset();
                    setUser({ ...user, hasPassword: true });
                  } catch (err) {
                    toast.error((err as Error).message);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {user.hasPassword && <Field label="Current password"><Input name="current" type="password" required autoComplete="current-password" /></Field>}
                <Field label="New password" hint="At least 8 characters."><Input name="new" type="password" minLength={8} required autoComplete="new-password" /></Field>
                <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={saving}>Update password</Button></div>
              </form>
            </Card>
            <Card>
              <Row title="Google account" description={user.googleLinked ? "Linked — you can sign in with Google." : "Not linked. Sign in with Google once to link it."}>
                <Badge tone={user.googleLinked ? "success" : "neutral"} dot>{user.googleLinked ? "Connected" : "Not connected"}</Badge>
              </Row>
              <Row title="Sign out everywhere" description="Ends every session on every device, including this one.">
                <Button
                  variant="outline"
                  onClick={async () => {
                    await authApi.logoutAll().catch(() => {});
                    toast.success("Signed out of all devices");
                    signOut();
                  }}
                >
                  <LogOut /> Sign out all
                </Button>
              </Row>
              <Row title="Last sign-in" description={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "—"}>
                <ShieldCheck className="size-5 text-success" />
              </Row>
            </Card>
          </>
        )}
      </div>
    </>
  );
}

export default function SettingsPage() {
  return <Suspense><SettingsInner /></Suspense>;
}
