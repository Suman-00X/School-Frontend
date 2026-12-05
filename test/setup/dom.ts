/* Journey tests: jsdom plus what the app expects from a browser, the MSW server, and a clean
   slate (storage, cache, DOM) after every test */
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { sessionStore, setAcademicYearHeader } from "@/common/api";
import { server } from "./server";

/* Browser APIs jsdom lacks */
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false
  })
});
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
Element.prototype.scrollIntoView ??= vi.fn();
Element.prototype.scrollTo ??= vi.fn() as unknown as typeof Element.prototype.scrollTo;

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  /* The session store also keeps the session in memory (storage can be blocked) */
  sessionStore.clear();
  setAcademicYearHeader(null);
  localStorage.clear();
  sessionStorage.clear();
});
afterAll(() => server.close());
