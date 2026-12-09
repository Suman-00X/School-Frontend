import { useEffect } from "react";
import { keepSessionAlive, sessionStore, signOutDevice } from "@/common/api";

/* Inactivity sign-out (AUD-128): after `minutes` without a click, key press, touch or scroll in
   any tab of the app, sign this device out. Activity is shared by the tabs (session.ts), and
   while the person is active the session is refreshed now and then, so the API (which ends a
   session unused for as long) keeps it. 0 (or no session): nothing happens. */

const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll", "mousemove"] as const;
/* Activity is written at most this often */
const NOTE_EVERY_MS = 10_000;
const CHECK_EVERY_MS = 15_000;

export const idleMessage = (minutes: number) =>
  `You were signed out after ${minutes} minutes without activity. Please sign in again.`;

export function useIdleSignOut(minutes: number) {
  useEffect(() => {
    if (!minutes) return;
    const limit = minutes * 60_000;
    let noted = 0;
    sessionStore.noteActivity();

    const onActivity = () => {
      const now = Date.now();
      if (now - noted < NOTE_EVERY_MS) return;
      noted = now;
      sessionStore.noteActivity(now);
      keepSessionAlive();
    };
    let signingOut = false;
    const check = () => {
      if (signingOut || !sessionStore.get() || Date.now() - sessionStore.lastActivity() <= limit) return;
      signingOut = true;
      void signOutDevice(idleMessage(minutes));
    };

    for (const name of EVENTS) window.addEventListener(name, onActivity, { passive: true, capture: true });
    /* Back to a tab that slept (a laptop lid): check at once */
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      for (const name of EVENTS) window.removeEventListener(name, onActivity, { capture: true });
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
    };
  }, [minutes]);
}
