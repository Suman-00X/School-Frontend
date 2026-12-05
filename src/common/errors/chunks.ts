/* Pages are loaded as separate files (chunks) on first visit. After a new release the old files
   are gone, so a tab opened before it fails to load the next page. The fix is a reload, which
   fetches the new release: done once by itself, then offered with a button (never a loop). */

const KEY = "school.chunk-reload";
const AGAIN_AFTER_MS = 60_000;

export function isChunkLoadError(error: unknown) {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError|Loading chunk [\w-]+ failed/i.test(
    text
  );
}

/* Reloads the page unless it already did so in the last minute, or the device is offline (a
   reload would replace the app with the browser's offline page); false when it won't */
export function reloadForNewVersion() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  let last = 0;
  try {
    last = Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    /* storage blocked: still reload once per page load */
  }
  if (Date.now() - last < AGAIN_AFTER_MS) return false;
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  window.location.reload();
  return true;
}

/* Vite reports a failed preload of a page's files with this event (before React sees the error) */
export function installChunkErrorRecovery() {
  window.addEventListener("vite:preloadError", e => {
    if (reloadForNewVersion()) e.preventDefault();
  });
}
