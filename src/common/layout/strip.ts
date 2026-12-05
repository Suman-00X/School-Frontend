import { useEffect, useLayoutEffect, useRef } from "react";

/* A row of tabs or sections that scrolls sideways when it doesn't fit (header tabs, the side
   list on a phone). useStrip(key) keeps the current item in view whenever `key` changes (the
   page), and marks the row's ends that hide more items (data-more="start end"), which the CSS
   fades so people see there is more to swipe to. */
export function useStrip<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const strip = ref.current;
    if (!strip || strip.scrollWidth <= strip.clientWidth + 1) return;
    const active = strip.querySelector<HTMLElement>(".active, [aria-current='page'], [aria-selected='true']");
    if (!active) return;
    /* Only sideways, and only this row: the page itself must not scroll */
    const box = strip.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    strip.scrollLeft += item.left + item.width / 2 - (box.left + box.width / 2);
  }, [key]);

  useEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const mark = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      const ends = [max > 1 && strip.scrollLeft > 1 && "start", max > 1 && strip.scrollLeft < max - 1 && "end"]
        .filter(Boolean)
        .join(" ");
      if (ends) strip.dataset.more = ends;
      else delete strip.dataset.more;
    };
    mark();
    strip.addEventListener("scroll", mark, { passive: true });
    const observer = new ResizeObserver(mark);
    observer.observe(strip);
    for (const child of Array.from(strip.children)) observer.observe(child);
    return () => {
      strip.removeEventListener("scroll", mark);
      observer.disconnect();
    };
  }, [key]);

  return ref;
}
