import { useEffect, useRef, useState, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useSchoolBrand } from "./useSchoolBrand";

/* Every signed-in page: the browser tab reads "<page> · <school>"; a page without its own h1
   gets a hidden one (the shell's name for it); a move to another page scrolls the content to the
   top (not on Back/Forward) and puts focus on the page's heading, so screen readers announce it.
   The page's name is its h1, else the active item of its side list, else its header tab. */
export function PageHeading({ fallback, mainRef }: { fallback: string; mainRef: RefObject<HTMLElement | null> }) {
  const brand = useSchoolBrand();
  const location = useLocation();
  const navType = useNavigationType();
  const [heading, setHeading] = useState({ name: fallback, own: true });
  /* Set on navigation: focus goes to the heading once it is on screen (pages load theirs) */
  const wantFocus = useRef(false);

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const own = document.querySelector<HTMLElement>(".content h1:not([data-shell-h1]), .header h1");
        const side = main.querySelector<HTMLElement>(".sidenav-item.active");
        const name = (own?.getAttribute("data-page-title") || own?.textContent || side?.textContent || fallback).trim();
        document.title = brand.name ? `${name} · ${brand.name}` : name;
        /* Focus to the heading after a navigation, unless the person has moved it since; from
           the stand-in on to the page's own heading when that arrives */
        const stand = main.querySelector<HTMLElement>("[data-shell-h1]");
        const focused = document.activeElement;
        const target = own ?? stand;
        if (
          target &&
          focused !== target &&
          (wantFocus.current
            ? focused === main || focused === document.body || focused === stand
            : /* The stand-in had focus; CSS hides it as soon as the page's h1 is there (focus falls to the body) */
              own && !!stand && (focused === stand || focused === document.body))
        ) {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
          wantFocus.current = false;
        }
        setHeading(h => (h.name === name && h.own === !!own ? h : { name, own: !!own }));
      });
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(main.parentElement ?? main, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [fallback, brand.name, mainRef]);

  /* Another page (not a new filter or tab in the address): top of the page, focus on its heading */
  const pathname = location.pathname;
  const shown = useRef(pathname);
  useEffect(() => {
    /* Not on the first page load (focus starts at the skip link) */
    if (shown.current === pathname) return;
    shown.current = pathname;
    const main = mainRef.current;
    if (!main) return;
    if (navType !== "POP") main.scrollTo({ top: 0 });
    const frame = requestAnimationFrame(() => {
      const focused = document.activeElement;
      /* The new page focused a field itself, or a dialog is open: leave it */
      if (focused && main.contains(focused) && focused.matches("input, textarea, select, [contenteditable='true']"))
        return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const target = document.querySelector<HTMLElement>(".content h1:not([data-shell-h1]), .header h1");
      /* No heading yet: hold focus on the content area until it appears */
      wantFocus.current = !target;
      const to = target ?? main;
      if (!to.hasAttribute("tabindex")) to.setAttribute("tabindex", "-1");
      to.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, navType, mainRef]);

  if (heading.own) return null;
  return (
    <h1 className="sr-only" data-shell-h1 tabIndex={-1}>
      {heading.name}
    </h1>
  );
}
