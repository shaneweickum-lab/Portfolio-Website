"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Flag, Send } from "lucide-react";
import { api } from "@/components/client/api";

interface Msg { id: string; mine: boolean; body: string; created_at: string }
interface Thread { with: { handle: string; display_name: string }; messages: Msg[] }

const time = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** A conversation. Polls for new messages while the page is visible. Messages are shown as plain text only. */
export function ChatPanel({ kind, id, heading, className = "" }: { kind: "f" | "p"; id: string; heading?: string; className?: string }) {
  const url = `/api/client/community/threads/${kind}/${id}/messages`;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [who, setWho] = useState<Thread["with"] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const stick = useRef(true);

  const merge = useCallback((incoming: Msg[]) => {
    if (incoming.length === 0) return;
    setMsgs((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const add = incoming.filter((m) => !seen.has(m.id));
      return add.length ? [...prev, ...add] : prev;
    });
    last.current = incoming[incoming.length - 1].created_at;
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<Thread>(url).then((t) => { if (cancelled) return; setWho(t.with); setMsgs(t.messages); last.current = t.messages.at(-1)?.created_at ?? null; })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not open the chat"));
    const timer = setInterval(() => {
      if (document.hidden) return;
      api<Thread>(last.current ? `${url}?after=${encodeURIComponent(last.current)}` : url).then((t) => !cancelled && merge(t.messages)).catch(() => {});
    }, 4000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [url, merge]);

  useEffect(() => { const el = box.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [msgs]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true); setError(null);
    try {
      const m = await api<Msg>(url, { method: "POST", body: JSON.stringify({ body: text }) });
      setText(""); stick.current = true; merge([m]);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not send"); }
    setBusy(false);
  }
  async function report(m: Msg) {
    const reason = window.prompt("What is wrong with this message? (optional)") ;
    if (reason === null) return;
    try { await api(`/api/client/community/messages/${m.id}/report`, { method: "POST", body: JSON.stringify({ reason }) }); setReported((s) => new Set(s).add(m.id)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not send the report"); }
  }

  return (
    <section className={`arcane-card static flex flex-col p-4 sm:p-5 ${className}`} aria-label={heading ?? "Chat"}>
      <h2 className="eyebrow mb-3">✦ {heading ?? (who ? `Chat with ${who.display_name}` : "Chat")}</h2>
      <div
        ref={box}
        onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}
        className="h-72 space-y-3 overflow-y-auto rounded-lg border border-signal/15 bg-surface-muted/50 p-3"
        role="log" aria-live="polite"
      >
        {msgs.length === 0 ? <p className="py-8 text-center text-sm text-faint">No messages yet. Say hello.</p> : msgs.map((m) => (
          <div key={m.id} className={`group flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.mine ? "bg-signal/20 text-foreground" : "bg-surface text-foreground ring-1 ring-signal/15"}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="mt-1 flex items-center gap-2 text-[10px] text-faint">
                {time(m.created_at)}
                {!m.mine ? (
                  reported.has(m.id) ? <span>Reported</span> :
                  <button type="button" onClick={() => report(m)} aria-label="Report this message" className="opacity-60 hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"><Flag size={11} aria-hidden /></button>
                ) : null}
              </p>
            </div>
          </div>
        ))}
      </div>
      {error ? <p role="alert" className="mt-2 text-sm text-danger">{error}</p> : null}
      <form onSubmit={send} className="mt-3 flex items-end gap-2">
        <label htmlFor={`chat-${id}`} className="sr-only">Message</label>
        <textarea
          id={`chat-${id}`} className="field min-h-11 flex-1 resize-none" rows={2} maxLength={1000} value={text} placeholder="Write a message…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
        />
        <button type="submit" className="btn-gold btn-sm h-11" disabled={busy || !text.trim()} aria-label="Send"><Send size={16} aria-hidden /></button>
      </form>
    </section>
  );
}
