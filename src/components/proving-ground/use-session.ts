"use client";

import { useSyncExternalStore } from "react";
import { SessionStore, initialSession, type Session } from "@/game/proving-ground/session";

/** One session for the whole game, shared by every scene. Created in the browser only. */
let store: SessionStore | null = null;
export function getStore(): SessionStore {
  if (!store) {
    let storage: Storage | null = null;
    try { storage = typeof window !== "undefined" ? window.localStorage : null; } catch { storage = null; }
    store = new SessionStore(storage);
  }
  return store;
}

const SERVER = initialSession();

export function useSession(): Session {
  const s = getStore();
  return useSyncExternalStore(s.subscribe, s.getState, () => SERVER);
}
