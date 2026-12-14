"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { api } from "@/components/client/api";
import { ErrorNote } from "@/components/client/page-header";
import { PageSkeleton } from "@/components/client/skeleton";

interface Profile { handle: string; display_name: string; bio: string }
interface Friend { id: string; handle: string; display_name: string; bio: string; unread: number }
interface FriendsData { friends: Friend[]; incoming: Friend[]; outgoing: Friend[] }
interface Person { handle: string; display_name: string; bio: string; relation: "none" | "friends" | "requested" | "incoming" }

function Unlock({ onUnlocked }: { onUnlocked: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await api("/api/client/community/access", { method: "POST", body: JSON.stringify({ code }) }); onUnlocked(); }
    catch (err) { setError(err instanceof Error ? err.message : "That code did not work"); }
    setBusy(false);
  }
  return (
    <div className="arcane-card static mx-auto max-w-xl space-y-4 p-5 sm:p-8">
      <p className="font-display text-xl text-foreground">Friends is for students and clients</p>
      <p className="text-muted">It opens when you join a paid course, book a session, or have an invitation code from Shane.</p>
      <form onSubmit={go} className="space-y-3">
        <label htmlFor="fr-code" className="label">Invitation code</label>
        <div className="flex gap-2">
          <input id="fr-code" className="field min-w-0 flex-1 uppercase" value={code} maxLength={32} autoComplete="off" onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="btn-gold btn-sm" disabled={busy || !code.trim()}>{busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null} Unlock</button>
        </div>
        {error ? <ErrorNote message={error} /> : null}
      </form>
      <div className="flex flex-wrap gap-3 text-sm">
        <Link href="/client/learning" className="text-signal hover:text-bright">Browse courses</Link>
        <Link href="/appointments" className="text-signal hover:text-bright">Book a session</Link>
      </div>
    </div>
  );
}

function ProfileForm({ initial, guidelines, onSaved }: { initial: Profile | null; guidelines: string[]; onSaved: (p: Profile) => void }) {
  const [f, setF] = useState({ handle: initial?.handle ?? "", display_name: initial?.display_name ?? "", bio: initial?.bio ?? "" });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { onSaved(await api<Profile>("/api/client/community/profile", { method: "PUT", body: JSON.stringify({ ...f, agree }) })); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save"); }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className="arcane-card static mx-auto max-w-2xl space-y-5 p-5 sm:p-8">
      <p className="text-muted">{initial ? "Your public profile. Only members can see it." : "Make a profile to find friends, chat, and read together. You choose a handle and a display name. Your email and real details are never shown."}</p>
      {error ? <ErrorNote message={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="fp-handle" className="label">Handle</label>
          <input id="fp-handle" className="field lowercase" maxLength={20} value={f.handle} onChange={(e) => setF({ ...f, handle: e.target.value.toLowerCase() })} placeholder="moonlit_reader" autoComplete="off" />
          <p className="mt-1 text-xs text-faint">3 to 20 letters, numbers or underscores. Friends find you by this.</p>
        </div>
        <div>
          <label htmlFor="fp-name" className="label">Display name</label>
          <input id="fp-name" className="field" maxLength={40} value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} placeholder="Maya" />
        </div>
      </div>
      <div>
        <label htmlFor="fp-bio" className="label">About you <span className="normal-case tracking-normal text-faint">(optional)</span></label>
        <textarea id="fp-bio" className="field min-h-20" maxLength={300} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder="What you are studying, what draws you to the cards…" />
      </div>
      {!initial ? (
        <div className="rounded-lg border border-signal/25 bg-surface-muted p-4">
          <p className="eyebrow mb-2">✦ Community guidelines</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{guidelines.map((g) => <li key={g}>{g}</li>)}</ul>
          <label className="mt-4 flex items-start gap-3 text-sm text-foreground">
            <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I agree to these guidelines, and I am 18 or older.</span>
          </label>
        </div>
      ) : null}
      <button type="submit" className="btn-gold" disabled={busy || (!initial && !agree)}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null} {initial ? "Save profile" : "Join"}
      </button>
    </form>
  );
}

export function FriendsView() {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [guidelines, setGuidelines] = useState<string[]>([]);
  const [data, setData] = useState<FriendsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Person[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [locked, setLocked] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    try { setData(await api<FriendsData>("/api/client/community/friends")); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load your friends"); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<{ profile: Profile | null; guidelines: string[]; access: boolean }>("/api/client/community/profile")
      .then((r) => { if (cancelled) return; setLocked(!r.access); setProfile(r.profile); setGuidelines(r.guidelines); if (r.profile) load(); })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load"));
    return () => { cancelled = true; };
  }, [load, reloadKey]);

  useEffect(() => {
    if (!profile) return;
    const t = setInterval(() => { if (!document.hidden) load(); }, 15000);
    return () => clearInterval(t);
  }, [profile, load]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try { setResults(await api<Person[]>(`/api/client/community/people?q=${encodeURIComponent(q)}`)); }
    catch (err) { setError(err instanceof Error ? err.message : "Search failed"); }
  }
  async function act(fn: () => Promise<unknown>) {
    setError(null);
    try { await fn(); await load(); if (results) setResults(await api<Person[]>(`/api/client/community/people?q=${encodeURIComponent(q)}`)); }
    catch (err) { setError(err instanceof Error ? err.message : "That did not work"); }
  }
  const request = (handle: string) => act(() => api("/api/client/community/friends", { method: "POST", body: JSON.stringify({ handle }) }));
  const answer = (id: string, action: "accept" | "decline" | "remove") => act(() => api(`/api/client/community/friends/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }));
  const block = (handle: string) => { if (window.confirm(`Block @${handle}? You will no longer see each other, and your chat ends.`)) act(() => api("/api/client/community/blocks", { method: "POST", body: JSON.stringify({ handle }) })); };

  if (profile === undefined && !error) return <PageSkeleton />;
  if (locked) return <Unlock onUnlocked={() => { setLocked(false); setProfile(undefined); setReloadKey((k) => k + 1); }} />;
  if (profile === null) return <ProfileForm initial={null} guidelines={guidelines} onSaved={(p) => { setProfile(p); load(); }} />;
  if (!profile) return <ErrorNote message={error ?? "Could not load"} />;

  return (
    <div className="space-y-10">
      {error ? <ErrorNote message={error} /> : null}

      {data && data.incoming.length > 0 ? (
        <section>
          <h2 className="eyebrow mb-3">✦ Friend requests ({data.incoming.length})</h2>
          <ul className="space-y-3">
            {data.incoming.map((f) => (
              <li key={f.id} className="arcane-card static flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0"><p className="font-display text-lg text-foreground">{f.display_name}</p><p className="text-xs text-faint">@{f.handle}</p></div>
                <div className="flex gap-2">
                  <button type="button" className="btn-gold btn-sm" onClick={() => answer(f.id, "accept")}>Accept</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => answer(f.id, "decline")}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="eyebrow mb-3">✦ Your friends {data ? `(${data.friends.length})` : ""}</h2>
        {!data ? <PageSkeleton /> : data.friends.length === 0 ? (
          <div className="arcane-card static p-6 text-center text-muted">No friends yet. Find someone below by their handle.</div>
        ) : (
          <ul className="space-y-3">
            {data.friends.map((f) => (
              <li key={f.id} className="arcane-card static flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-display text-lg text-foreground">{f.display_name} <span className="text-sm text-faint">@{f.handle}</span></p>
                  {f.bio ? <p className="line-clamp-1 text-sm text-muted">{f.bio}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/client/friends/chat/${f.id}`} className="btn-gold btn-sm">
                    Chat{f.unread > 0 ? <span className="ml-1 rounded-full bg-surface px-2 text-xs text-bright" aria-label={`${f.unread} new`}>{f.unread}</span> : null}
                  </Link>
                  <Link href={`/client/studio/together/new?friend=${encodeURIComponent(f.handle)}`} className="btn-ghost btn-sm">Read together</Link>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => { if (window.confirm(`Remove ${f.display_name} from your friends?`)) answer(f.id, "remove"); }}>Remove</button>
                  <button type="button" className="btn-ghost btn-sm" onClick={() => block(f.handle)}>Block</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {data && data.outgoing.length > 0 ? <p className="mt-3 text-xs text-faint">Waiting on: {data.outgoing.map((f) => `@${f.handle}`).join(", ")}</p> : null}
      </section>

      <section>
        <h2 className="eyebrow mb-3">✦ Find people</h2>
        <form onSubmit={search} className="flex gap-2">
          <label htmlFor="fp-search" className="sr-only">Search by handle</label>
          <input id="fp-search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start of a handle, like moon…" autoComplete="off" />
          <button type="submit" className="btn-gold shrink-0" disabled={q.trim().length < 2}><Search size={16} aria-hidden /> Search</button>
        </form>
        {results ? (
          results.length === 0 ? <p className="mt-4 text-sm text-muted">Nobody found. Only members with a profile appear, and the handle has to start with what you typed.</p> : (
            <ul className="mt-4 space-y-3">
              {results.map((p) => (
                <li key={p.handle} className="arcane-card static flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0"><p className="font-display text-lg text-foreground">{p.display_name} <span className="text-sm text-faint">@{p.handle}</span></p>{p.bio ? <p className="line-clamp-2 text-sm text-muted">{p.bio}</p> : null}</div>
                  {p.relation === "none" ? <button type="button" className="btn-gold btn-sm" onClick={() => request(p.handle)}>Add friend</button>
                    : p.relation === "incoming" ? <button type="button" className="btn-gold btn-sm" onClick={() => request(p.handle)}>Accept request</button>
                    : <span className="text-sm text-faint">{p.relation === "friends" ? "Friends" : "Requested"}</span>}
                </li>
              ))}
            </ul>
          )
        ) : null}
      </section>

      <section>
        <h2 className="eyebrow mb-3">✦ Your profile</h2>
        {editing ? <ProfileForm initial={profile} guidelines={guidelines} onSaved={(p) => { setProfile(p); setEditing(false); }} /> : (
          <div className="arcane-card static flex flex-wrap items-center justify-between gap-3 p-4">
            <div><p className="font-display text-lg text-foreground">{profile.display_name} <span className="text-sm text-faint">@{profile.handle}</span></p>{profile.bio ? <p className="text-sm text-muted">{profile.bio}</p> : null}</div>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setEditing(true)}>Edit</button>
          </div>
        )}
      </section>
    </div>
  );
}
