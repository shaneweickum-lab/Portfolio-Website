"use client";

import { useEffect, useState } from "react";
import type { Spread } from "@/data/spreads";
import { layout } from "@/lib/spread-def";
import { api } from "@/components/client/api";

interface Row { id: string; name: string; blurb: string; positions: Spread["positions"] }

/** The member's own spreads ("custom:<uuid>") followed by the community's approved ones ("community:<uuid>"). Quietly empty if they cannot be loaded. */
export function useCustomSpreads(): Spread[] {
  const [list, setList] = useState<Spread[]>([]);
  useEffect(() => {
    let off = false;
    Promise.all([
      api<Row[]>("/api/client/studio/spreads").catch(() => [] as Row[]),
      api<Row[]>("/api/client/studio/spreads/community").catch(() => [] as Row[]),
    ]).then(([mine, community]) => {
      if (off) return;
      setList([
        ...mine.map((r) => layout(`custom:${r.id}`, r.name, r.blurb, r.positions)),
        ...community.map((r) => layout(`community:${r.id}`, r.name, r.blurb, r.positions)),
      ]);
    });
    return () => { off = true; };
  }, []);
  return list;
}
