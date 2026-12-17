/**
 * After a new deployment, a page that was already open still asks for the old build's code files when it loads a part
 * on demand (the 3D arena, for example). Those files are gone, so the import fails. Reloading picks up the new build.
 */
const STALE = /ChunkLoadError|Loading chunk [\w-]+ failed|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;
const KEY = "stale-build-reload-at";

export function isStaleBuildError(e: unknown): boolean {
  const msg = e instanceof Error ? `${e.name} ${e.message}` : String(e ?? "");
  return STALE.test(msg);
}

/** Whether a reload for a new build is still allowed (not already tried in the last 30 seconds). */
export function canReloadForNewBuild(): boolean {
  try { return Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) >= 30_000; } catch { return true; }
}

/** Reloads the page once to fetch the current build. Returns false if it already tried in the last 30 seconds. */
export function reloadForNewBuild(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* storage blocked: still try once */ }
  window.location.reload();
  return true;
}
