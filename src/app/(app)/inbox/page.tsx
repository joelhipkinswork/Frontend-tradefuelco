"use client";

import { ArrowLeft, Bot, Briefcase, MessageSquare, PhoneMissed, Send, Settings2, ShieldAlert, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Segmented, Sheet, Switch, Textarea } from "@/components/ui";
import { canManage, sendMessage, setAi, threadToCustomer, updateThread, useStore } from "@/lib/store";
import { cn, relativeTime } from "@/lib/utils";

function Inbox() {
  const s = useStore();
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [filter, setFilter] = useState<"open" | "spam">("open");
  const [settings, setSettings] = useState(false);
  const [text, setText] = useState("");
  const list = s.threads.filter((t) => t.spam === (filter === "spam")).sort((a, b) => (b.messages.at(-1)?.at ?? "9").localeCompare(a.messages.at(-1)?.at ?? "9"));
  const t = s.threads.find((x) => x.id === id);
  const job = t?.customerId ? s.jobs.find((j) => j.customerId === t.customerId && !["Done", "Lost"].includes(j.stage)) : undefined;
  const unread = t?.unread;
  useEffect(() => { if (id && unread) void updateThread(id, { unread: false }); }, [id, unread]);

  return (
    <>
      <PageHeader title="Inbox" description="Texts, missed calls and website messages. Texting out isn't connected yet, so replies are only saved here." actions={canManage(s) && <Button variant="outline" onClick={() => setSettings(true)}><Settings2 /> Call and text answering</Button>} />
      <Card className="grid h-[calc(100dvh-230px)] min-h-[460px] overflow-hidden lg:grid-cols-[320px_1fr]">
        <div className={cn("min-h-0 flex-col border-r", t ? "hidden lg:flex" : "flex")}>
          <div className="border-b p-3"><Segmented value={filter} onChange={setFilter} options={[{ value: "open", label: "Customers" }, { value: "spam", label: `Blocked (${s.threads.filter((x) => x.spam).length})` }]} /></div>
          <ul className="flex-1 overflow-y-auto scrollbar-thin">
            {list.map((x) => (
              <li key={x.id}>
                <button onClick={() => router.replace(`/inbox?id=${x.id}`)} className={cn("flex w-full items-start gap-3 border-b px-4 py-3 text-left hover:bg-surface-2/60", x.id === id && "bg-surface-2")}>
                  <Avatar name={x.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm"><span className={cn("truncate", x.unread ? "font-bold" : "font-medium")}>{x.name}</span><span className="ml-auto shrink-0 text-[11px] text-muted">{x.messages.length ? relativeTime(x.messages.at(-1)!.at) : "new"}</span></p>
                    <p className="truncate text-xs text-muted">{x.messages.at(-1)?.text ?? "No messages yet"}</p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">{x.kind === "Missed call" ? <PhoneMissed className="size-3" /> : <MessageSquare className="size-3" />}{x.kind}{x.unread && <span className="ml-auto size-2 rounded-full bg-brand" aria-label="Unread" />}</p>
                  </div>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="p-6 text-center text-sm text-muted">Nothing here.</li>}
          </ul>
        </div>

        {!t ? (
          <div className="hidden items-center justify-center lg:flex"><EmptyState icon={MessageSquare} title="Pick a conversation" /></div>
        ) : (
          <div className="flex min-h-0 min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Back" onClick={() => router.replace("/inbox")}><ArrowLeft /></Button>
              <div className="min-w-48 flex-1"><p className="font-semibold">{t.customerId ? <Link href={`/customers/${t.customerId}`} className="hover:underline">{t.name}</Link> : t.name}</p><p className="text-xs text-muted">{t.phone}</p></div>
              {job && <Link href={`/jobs/${job.id}`}><Button variant="outline" size="sm"><Briefcase /> {job.title}</Button></Link>}
              {!t.customerId && !t.spam && <Button variant="outline" size="sm" onClick={() => threadToCustomer(t.id)}><UserPlus /> Save as customer</Button>}
              <Button variant="ghost" size="sm" onClick={() => { void updateThread(t.id, { spam: !t.spam, unread: false }); toast(t.spam ? "Moved back to customers" : "Blocked"); router.replace("/inbox"); }}><ShieldAlert /> {t.spam ? "Not spam" : "Block"}</Button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto bg-bg p-4 scrollbar-thin">
              {t.messages.map((m) => (
                <div key={m.id} className={cn("w-fit max-w-[80%] sm:max-w-[65%]", m.from !== "customer" && "ml-auto")}>
                  <p className={cn("rounded-2xl px-4 py-2.5 text-sm", m.from === "customer" ? "rounded-bl-md bg-surface" : m.from === "you" ? "rounded-br-md bg-primary text-primary-fg" : "rounded-br-md bg-brand-soft")}>{m.text}</p>
                  <p className={cn("mt-1 text-[11px] text-muted", m.from !== "customer" && "text-right")}>{m.from === "assistant" ? "Assistant, " : m.from === "you" ? "You, " : ""}{relativeTime(m.at)}</p>
                </div>
              ))}
            </div>
            {!t.spam && (
              <div className="border-t p-3">
                <div className="mb-2 flex items-center justify-between px-1 text-xs"><span className="flex items-center gap-1.5 text-muted"><Bot className="size-3.5" /> {t.autoReply ? "Set to answer by assistant once your number is connected." : "You are answering this one."}</span><Switch checked={t.autoReply} onChange={(v) => updateThread(t.id, { autoReply: v })} label="Assistant answers" /></div>
                <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const say = text.trim(); if (!say) return; setText(""); if (!(await sendMessage(t.id, say))) setText(say); }}>
                  <Input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" placeholder="Write a reply… (saved here, not texted yet)" className="rounded-full" />
                  <Button type="submit" size="icon" aria-label="Send" disabled={!text.trim()}><Send /></Button>
                </form>
              </div>
            )}
          </div>
        )}
      </Card>

      <Sheet open={settings} onClose={() => setSettings(false)} title="Call and text answering" description="What the assistant does when you can't pick up.">
        <div className="mb-2 rounded-2xl bg-brand-soft p-4 text-sm"><p className="font-semibold">Not live yet</p><p className="mt-1">These settings are saved, but no calls or texts are answered until a phone number is connected.</p></div>
        <div className="divide-y">
          {([["answerCalls", "Answer missed calls", "Picks up when you don't and takes down the job"], ["textBack", "Text back right away", "Replies to missed calls and website forms"], ["blockSpam", "Block spam callers", "Keeps sales calls out of your inbox"]] as const).map(([k, label, d]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-4"><div><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted">{d}</p></div><Switch checked={s.ai[k]} onChange={(v) => setAi({ [k]: v })} label={label} /></div>
          ))}
        </div>
        <div className="mt-4 space-y-4">
          <Field label="Let it ring first (seconds)"><Input type="number" min={0} max={60} value={s.ai.ringSeconds} onChange={(e) => setAi({ ringSeconds: Math.min(60, Math.max(0, Number(e.target.value))) })} /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Answer from"><Input type="time" value={s.ai.from} onChange={(e) => setAi({ from: e.target.value })} /></Field><Field label="Until"><Input type="time" value={s.ai.to} onChange={(e) => setAi({ to: e.target.value })} /></Field></div>
          <Field label="What it says first"><Textarea value={s.ai.greeting} onChange={(e) => setAi({ greeting: e.target.value })} /></Field>
        </div>
      </Sheet>
    </>
  );
}

export default function InboxPage() {
  return <Suspense><Inbox /></Suspense>;
}
