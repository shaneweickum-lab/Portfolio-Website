"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Megaphone, Pin } from "lucide-react";
import { api, formatDay } from "./api";

interface Post { id: string; kind: "announcement" | "resource" | "note"; title: string; body: string; url: string | null; pinned: boolean; created_at: string }
const LABEL = { announcement: "Announcement", resource: "Resource", note: "Class note" } as const;

/** The teacher's board at the top of a classroom. Renders nothing until the teacher has posted something. */
export function TeachersBoard({ school }: { school: "magick" | "technology" }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  useEffect(() => {
    let off = false;
    api<Post[]>(`/api/client/classroom/${school}`).then((d) => !off && setPosts(d)).catch(() => !off && setPosts([]));
    return () => { off = true; };
  }, [school]);
  if (!posts || posts.length === 0) return null;
  const shelf = posts.filter((p) => p.kind === "resource");
  const rest = posts.filter((p) => p.kind !== "resource");
  return (
    <section aria-labelledby="board" className="mb-10">
      <h2 id="board" className="eyebrow mb-4"><Megaphone size={14} aria-hidden /> From your teacher</h2>
      {rest.length > 0 && (
        <ul className="space-y-3">
          {rest.map((p) => (
            <li key={p.id} className="arcane-card static p-5">
              <p className="text-xs text-faint">{p.pinned ? <><Pin size={11} className="mr-1 inline" aria-label="Pinned" />Pinned · </> : null}{LABEL[p.kind]} · {formatDay(p.created_at)}</p>
              <h3 className="mt-1 font-display text-xl text-foreground">{p.title}</h3>
              {p.body ? <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{p.body}</p> : null}
            </li>
          ))}
        </ul>
      )}
      {shelf.length > 0 && (
        <div className="mt-6">
          <p className="mb-3 text-sm text-muted">Resource shelf</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {shelf.map((p) => (
              <li key={p.id} className="arcane-card static p-4">
                <p className="font-medium text-foreground">{p.pinned ? "📌 " : ""}{p.title}</p>
                {p.body ? <p className="mt-1 text-sm text-muted">{p.body}</p> : null}
                {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 break-all text-sm text-ember hover:text-bright">Open <ExternalLink size={12} aria-hidden /></a> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
