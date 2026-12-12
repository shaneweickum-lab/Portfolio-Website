"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  /** Machine-readable reason some endpoints add to an error (e.g. "outside_rules"). */
  code?: string | null;
}

export async function adminRequest<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    if (res.ok) return { ok: true, status: res.status, data: body as T, error: null };
    const err = body as { error?: string; code?: string } | null;
    const message = err?.error ?? `Request failed (${res.status})`;
    return { ok: false, status: res.status, data: null, error: message, code: err?.code ?? null };
  } catch {
    return { ok: false, status: 0, data: null, error: "Network error. Please try again." };
  }
}

/** Loads an admin endpoint; sends the user back to /admin when the session has expired. A null url loads nothing. */
export function useAdminData<T>(url: string | null) {
  const router = useRouter();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (url === null) return;
    let cancelled = false;
    adminRequest<T>(url).then((r) => {
      if (cancelled) return;
      if (r.status === 401) {
        router.replace("/admin");
        return;
      }
      if (r.ok) {
        setData(r.data);
        setError(null);
      } else {
        setError(r.error);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [url, tick, router]);

  // A home-screen app is rarely closed: refresh when it comes back to the foreground after a while.
  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 30_000) setTick((t) => t + 1);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const reload = useCallback(() => {
    setLoading(true);
    setTick((t) => t + 1);
  }, []);

  return { data, setData, error, loading, reload };
}
