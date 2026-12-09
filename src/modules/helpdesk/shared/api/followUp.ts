import { addHeaderProvider, sessionStore } from "@/common/api";

/* Follow-up codes of anonymous tickets (AUD-141). An anonymous ticket stores no raiser: the API
   gives its raiser a token once (on the raise, or in the list for an older ticket), and the
   raiser sends their tokens back in X-Helpdesk-Follow-Up on every …/tickets call.

   They are kept in localStorage per school and person, under a key that does not show the
   person's id, and stay at sign-out (unlike the person's other traces, session.ts): losing them
   loses the ticket. Another device needs the code (shown on the ticket page, added in My
   tickets). */

const PREFIX = "school.helpdeskFollowUp.";
const MAX_CODES = 100;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/* FNV-1a, 2 x 32 bits: a key that is not the id itself */
const keyOf = (text: string) => {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x85ebca6b) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
};

const storageKey = () => {
  const session = sessionStore.get();
  return session ? PREFIX + keyOf(`${session.school.id}:${session.user.id}`) : null;
};

/* ticket id -> token */
const readCodes = (): Record<string, string> => {
  const key = storageKey();
  if (!key) return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed).filter((e): e is [string, string] => typeof e[1] === "string" && TOKEN.test(e[1]))
    );
  } catch {
    return {};
  }
};

const writeCodes = (codes: Record<string, string>) => {
  const key = storageKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(Object.fromEntries(Object.entries(codes).slice(-MAX_CODES))));
  } catch {
    /* storage blocked: the code is shown on the ticket page to note down */
  }
};

export const isFollowUpCode = (code: string) => TOKEN.test(code.trim());

/* Keep the code of a ticket (a new one replaces the old) */
export const keepFollowUpCode = (ticketId: string, code: string) => {
  if (!isFollowUpCode(code)) return;
  const codes = readCodes();
  if (codes[ticketId] === code.trim()) return;
  writeCodes({ ...codes, [ticketId]: code.trim() });
};

export const followUpCodeOf = (ticketId: string): string | null => readCodes()[ticketId] ?? null;

export const FOLLOW_UP_HEADER = "X-Helpdesk-Follow-Up";

/* The raiser's ticket routes: /helpdesk/me/tickets… and /me/helpdesk/tickets… */
const RAISER_TICKETS = /^\/(helpdesk\/me|me\/helpdesk)\/tickets(\/|$|\?)/;

addHeaderProvider(path => {
  if (!RAISER_TICKETS.test(path)) return undefined;
  const codes = Object.values(readCodes());
  return codes.length ? { [FOLLOW_UP_HEADER]: codes.join(",") } : undefined;
});
