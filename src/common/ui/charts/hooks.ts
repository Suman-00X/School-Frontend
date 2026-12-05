import { useCallback, useState, type KeyboardEvent } from "react";

/* The element's width, kept up to date (a callback ref, so it also works when the element
   mounts later, e.g. after an empty state) */
export function useWidth<T extends HTMLElement>() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((el: T | null) => {
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(entries => setWidth(Math.floor(entries[0]!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* Keyboard: left and right move the highlighted category, Escape clears it */
export function useActiveIndex(count: number) {
  const [active, setActive] = useState<number | null>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    if (!count) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      setActive(a => (a === null ? 0 : Math.min(count - 1, a + 1)));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive(a => (a === null ? count - 1 : Math.max(0, a - 1)));
    } else if (e.key === "Escape") setActive(null);
  };
  return { active, setActive, onKeyDown };
}
