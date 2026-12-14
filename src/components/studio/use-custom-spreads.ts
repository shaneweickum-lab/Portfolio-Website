"use client";

import { useEffect, useState } from "react";
import type { Spread } from "@/data/spreads";
import { layout } from "@/lib/spread-def";
import { api } from "@/components/client/api";

interface Row { id: string; name: string; blurb: string; positions: Spread["positions"] }

/** The member's own spreads, as full layouts with ids like "custom:<uuid>". Quietly empty if they cannot be loaded. */
export function useCustomSpreads(): Spread[] {
  const [list, setList] = useState<Spread[]>([]);
  useEffect(() => {
    let off = false;
    api<Row[]>("/api/client/studio/spreads").then((rows) => { if (!off) setList(rows.map((r) => layout(`custom:${r.id}`, r.name, r.blurb, r.positions))); }).catch(() => {});
    return () => { off = true; };
  }, []);
  return list;
}
