"use client";

import { LogOut, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { TRADES } from "@/components/shell/workspace-gate";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, PageHeader, Select, Switch, Tabs } from "@/components/ui";
import { API_URL, authApi, usersApi } from "@/lib/api";
import { isTeam, useAuth } from "@/lib/auth";
import { canManage, setNotify, updateCompany, useStore } from "@/lib/store";
import { copyText } from "@/lib/utils";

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
  const s = useStore();
  const c = s.company;
  const allowed = canManage(s);
  const formUrl = `${API_URL}/intake/${c.intakeKey}/leads`;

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
            <CardHeader title="Your profile" description="Shown to your team and Trade Fuel." />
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
            <form
              key={c.id}
              className="p-5"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const v = (k: string) => String(f.get(k) ?? "").trim();
                setSaving(true);
                const ok = await updateCompany({
                  name: v("name"), trade: v("trade"), phone: v("phone"), email: v("email"), website: v("website"), address: v("address"), serviceArea: v("serviceArea"), hours: v("hours"),
                  services: [...new Set(v("services").split(",").map((x) => x.trim()).filter(Boolean))],
                });
                setSaving(false);
                if (ok) toast.success("Business details saved");
              }}
            >
              <fieldset disabled={!allowed} className="grid gap-4 sm:grid-cols-2">
                <Field label="Business name"><Input name="name" required defaultValue={c.name} /></Field>
                <Field label="Trade"><Select name="trade" defaultValue={c.trade}>{[...new Set([c.trade, ...TRADES])].map((t) => <option key={t}>{t}</option>)}</Select></Field>
                <Field label="Main phone" hint="Shown to homeowners on quotes and invoices."><Input name="phone" type="tel" defaultValue={c.phone} /></Field>
                <Field label="Business email" hint="Replies to your quotes and invoices go here."><Input name="email" type="email" defaultValue={c.email} /></Field>
                <Field label="Website"><Input name="website" defaultValue={c.website} /></Field>
                <Field label="Postal address" hint="Needed at the bottom of marketing email."><Input name="address" defaultValue={c.address} /></Field>
                <Field label="Service area" hint="Towns or ZIP codes you serve."><Input name="serviceArea" defaultValue={c.serviceArea} /></Field>
                <Field label="Business hours"><Input name="hours" defaultValue={c.hours} /></Field>
                <div className="sm:col-span-2"><Field label="Services" hint="Separate with commas. These are the choices when you add a lead or a job."><Input name="services" defaultValue={c.services.join(", ")} /></Field></div>
                {allowed ? <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={saving}>Save</Button></div> : <p className="text-xs text-muted sm:col-span-2">Only an owner or manager can change these.</p>}
              </fieldset>
            </form>
          </Card>
        )}

        {tab === "business" && allowed && (
          <Card>
            <CardHeader title="Website form" description="Whoever runs your website can send its form here, and every request lands in Leads." />
            <div className="flex gap-2 p-5"><Input readOnly value={formUrl} aria-label="Form address" onFocus={(e) => e.target.select()} /><Button variant="outline" onClick={async () => { await copyText(formUrl); toast.success("Copied"); }}>Copy</Button></div>
            {isTeam(user) && <p className="px-5 pb-5 text-xs text-muted">POST JSON: name, phone or email, and optionally city, service, message, source. Calls go to the same address ending in /calls: phone, outcome (Answered, Missed or Voicemail), durationSec, caller, source.</p>}
          </Card>
        )}

        {tab === "notifications" && (
          <Card>
            <CardHeader title="Notifications" description={s.canEmail ? "Emails to the owners and managers of this business." : "Emails to the owners and managers. They start once email is set up on the server."} className="pb-3" />
            <fieldset disabled={!allowed}>
              {([["newLead", "New lead", "The moment someone fills in your website form."], ["missedCall", "Missed calls", "When a tracked call goes unanswered."], ["quoteAnswered", "Quote answered", "When a homeowner accepts or declines."], ["invoicePaid", "Invoice paid online", ""]] as const).map(([k, title, d]) => (
                <Row key={k} title={title} description={d}><Switch checked={s.notify[k]} onChange={(v) => setNotify({ [k]: v })} label={title} /></Row>
              ))}
            </fieldset>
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
              <Row title="Google account" description={user.googleLinked ? "Linked. You can sign in with Google." : "Not linked. Sign in with Google once to link it."}>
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
              <Row title="Last sign-in" description={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"}>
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
