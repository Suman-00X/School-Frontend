import { useSyncExternalStore } from "react";

/* Whether a CSS media query matches now (follows resizes, zoom, device rotation) */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    notify => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

/* Phones, tablets and a laptop zoomed to 200 %: the shell's narrow layout (layout.css) */
export const NARROW_SCREEN = "(max-width: 960px)";
export const useNarrowScreen = () => useMediaQuery(NARROW_SCREEN);
