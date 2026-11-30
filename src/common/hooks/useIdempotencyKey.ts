import { useCallback, useRef } from "react";

/* A random UUID; crypto.randomUUID needs a secure context (https or localhost), so plain
   http on a school's network falls back to getRandomValues */
export function newIdempotencyKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/* The Idempotency-Key for one submission of a money-moving form: the same key while the
   same request is sent again (a retry after a timeout or a lost answer gets the first
   result back), a new one when anything in the request changes.

     const keyFor = useIdempotencyKey();
     record.mutate({ ...body, idempotencyKey: keyFor(body) });  */
export function useIdempotencyKey() {
  const last = useRef<{ request: string; key: string } | null>(null);
  return useCallback((request: unknown) => {
    const serialized = JSON.stringify(request);
    if (last.current?.request !== serialized) last.current = { request: serialized, key: newIdempotencyKey() };
    return last.current.key;
  }, []);
}
