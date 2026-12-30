"use client";

import { ArrowUp, Mic } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Mark } from "@/components/shell/logo";
import { TodoList } from "@/components/todo-list";
import { Button, Card, CardHeader } from "@/components/ui";
import { EXAMPLES, runCommand, type Reply } from "@/lib/assistant";
import { getState, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Turn extends Reply { from: "you" | "assistant" }
interface Recognition { lang: string; onresult: (e: { results: { [i: number]: { [i: number]: { transcript: string } } } }) => void; onend: () => void; onerror: () => void; start(): void; stop(): void }

export default function AssistantPage() {
  const { isDemo } = useStore().company;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [turns]);
  useEffect(() => () => rec.current?.stop(), []);

  async function ask(q: string) {
    if (!q.trim() || busy) return;
    setBusy(true);
    setTurns((t) => [...t, { from: "you", text: q.trim() }]);
    setText("");
    const reply = await runCommand(q, getState());
    setTurns((t) => [...t, { from: "assistant", ...reply }]);
    setBusy(false);
  }

  function listen() {
    if (listening) return rec.current?.stop();
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Speech) return toast.error("Voice doesn't work in this browser. Try Chrome or Safari.");
    const r = new Speech();
    r.lang = "en-US";
    // Put the words in the box instead of running them, so a misheard name can be fixed.
    r.onresult = (e) => setText(e.results[0]![0]!.transcript);
    r.onend = () => setListening(false);
    r.onerror = () => { setListening(false); toast.error("I couldn't hear that. Check that the microphone is allowed."); };
    rec.current = r;
    r.start();
    setListening(true);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card className="flex h-[calc(100dvh-130px)] min-h-[500px] flex-col xl:col-span-2">
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin" aria-live="polite">
          {turns.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Mark className="mb-4 size-14 text-brand" />
              <h1 className="text-3xl font-extrabold tracking-tight">What do you need done?</h1>
              <p className="mt-2 max-w-md text-sm text-muted">Ask for a quote, an invoice or who still owes you. You check everything before it goes out.</p>
              <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">{EXAMPLES.filter((e) => isDemo || !/Tony|Greg/.test(e)).map((e) => <Button key={e} variant="outline" size="sm" onClick={() => ask(e)}>{e}</Button>)}</div>
            </div>
          ) : (
            <div className="space-y-4">
              {turns.map((t, i) => (
                <div key={i} className={cn("max-w-[85%] text-sm", t.from === "you" && "ml-auto w-fit")}>
                  <p className={cn("rounded-2xl px-4 py-2.5", t.from === "you" ? "rounded-br-md bg-primary text-primary-fg" : "w-fit rounded-bl-md bg-surface-2")}>{t.text}</p>
                  {t.links && <div className="mt-2 flex flex-wrap gap-2">{t.links.map((l, n) => <Link key={n} href={l.href}><Button variant="outline" size="sm">{l.label}</Button></Link>)}</div>}
                </div>
              ))}
              <div ref={end} />
            </div>
          )}
        </div>
        <div className="p-4">
          <form className="flex items-center gap-2 rounded-full border bg-surface p-1.5 pl-5 focus-within:border-brand focus-within:ring-4 focus-within:ring-ring" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Ask the assistant" placeholder={listening ? "Listening…" : isDemo ? "Quote for Tony for 2 bedrooms $1,300" : "Quote for (customer name) for…"} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
            <Button type="button" variant={listening ? "danger" : "ghost"} size="icon" aria-label={listening ? "Stop listening" : "Speak"} onClick={listen}><Mic /></Button>
            <Button type="submit" size="icon" aria-label="Ask" disabled={!text.trim() || busy}><ArrowUp /></Button>
          </form>
          <p className="mt-2 text-center text-xs text-muted">Preview: it understands simple requests like the examples. Real AI gets connected later.</p>
        </div>
      </Card>
      <Card className="h-fit pb-1"><CardHeader title="Waiting on you" description="Drafts to check and people to answer" className="pb-3" /><TodoList limit={8} /></Card>
    </div>
  );
}
