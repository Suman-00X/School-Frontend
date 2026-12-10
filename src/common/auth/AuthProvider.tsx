import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  api,
  endSession,
  isApiError,
  onClientEvent,
  restoreSession,
  sessionFrom,
  sessionStore,
  signOutDevice,
  SIGNED_IN_KEY,
  type AccessView,
  type Session
} from "@/common/api";
import { setSchoolFormats } from "@/common/utils/format";
import { AuthContext, type AuthContextValue, type LoginResult, type Me, type Status } from "./authContext";
import { SessionBusyNotice } from "./SessionBusyNotice";
import { useIdleSignOut } from "./useIdleSignOut";

const ACCESS_REFETCH_MS = 2 * 60_000;
const NOT_SIGNED_IN = new Error("Not signed in");

/* The modules a school can be without (the platform switches them on per school) */
const ADD_ON_MODULES = [
  "finance",
  "communication",
  "reports",
  "files",
  "library",
  "transport",
  "hostel",
  "hr",
  "inventory",
  "helpdesk"
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  /* After a reload the session is in the refresh cookie: "loading" while it is asked for */
  const [status, setStatus] = useState<Status>(() =>
    sessionStore.get() || sessionStore.maybeSignedIn() ? "loading" : "signedOut"
  );
  const [session, setSession] = useState<Session | null>(() => sessionStore.get());
  const [me, setMe] = useState<Me | null>(null);
  const [access, setAccess] = useState<AccessView | null>(null);
  const [endedMessage, setEndedMessage] = useState<string | null>(null);
  const [bootError, setBootError] = useState<unknown>(null);
  const lastAccessFetch = useRef(0);

  /* Promise chains rather than async/await: state is set when the answer arrives, never
     synchronously, so the first load can start from an effect */
  const loadAccess = useCallback(() => {
    lastAccessFetch.current = Date.now();
    return api.get<AccessView>("/administration/access/me/access").then(res => setAccess(res.data));
  }, []);

  /* The profile carries the school's formats: every date, time and amount follows them */
  const loadMe = useCallback(
    () =>
      api.get<Me>("/me").then(res => {
        setSchoolFormats(res.data.formats);
        setMe(res.data);
      }),
    []
  );

  /* Load the profile and access (after a reload, first a new access token from the cookie);
     the status says "loading" meanwhile (boot sets it) */
  const load = useCallback(
    () =>
      restoreSession()
        .then(signedIn => {
          if (!signedIn) throw NOT_SIGNED_IN;
          return Promise.all([loadMe(), loadAccess()]);
        })
        .then(() => {
          setSession(sessionStore.get());
          setStatus(sessionStore.get() ? "ready" : "signedOut");
        })
        .catch((e: unknown) => {
          /* No session (or the refresh ended it, saying why). A 401 has already ended the session.
             Any other refusal (e.g. "School not found") means this session can't be used either;
             a network or server error, or still too many requests (429) after the client's
             retries, can be retried (the cookie is still there). */
          if (e === NOT_SIGNED_IN) setStatus("signedOut");
          else if (isApiError(e) && e.status < 500 && e.status !== 429) {
            if (sessionStore.get()) endSession(e.message);
            else setStatus("signedOut");
          } else if (!sessionStore.get() && !sessionStore.maybeSignedIn()) setStatus("signedOut");
          else {
            setBootError(e);
            setStatus("error");
          }
        }),
    [loadAccess, loadMe]
  );

  const boot = useCallback(async () => {
    setStatus("loading");
    setBootError(null);
    await load();
  }, [load]);

  /* First load with a session (or a device that was signed in): the status already starts as "loading" */
  useEffect(() => {
    if (sessionStore.get() || sessionStore.maybeSignedIn()) void load();
  }, [load]);

  /* The client tells us when the session ends or a call was refused */
  useEffect(
    () =>
      onClientEvent(e => {
        if (e.type === "session-ended") {
          queryClient.clear();
          setSession(null);
          setMe(null);
          setAccess(null);
          setEndedMessage(e.message ?? null);
          setStatus("signedOut");
        } else if (e.type === "forbidden" && Date.now() - lastAccessFetch.current > 5_000) {
          void loadAccess().catch(() => undefined);
        }
      }),
    [loadAccess, queryClient]
  );

  /* Access changes apply on the next request: re-check when the window regains focus */
  useEffect(() => {
    const onFocus = () => {
      if (status === "ready" && Date.now() - lastAccessFetch.current > ACCESS_REFETCH_MS)
        void loadAccess().catch(() => undefined);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadAccess, status]);

  /* Another tab signed in (the cookie now holds that session: take it up) or out */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SIGNED_IN_KEY) return;
      if (!e.newValue) {
        if (sessionStore.get()) endSession();
      } else {
        sessionStore.clear();
        void boot();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [boot]);

  /* Inactivity sign-out (AUD-128), when the session has a limit */
  useIdleSignOut(status === "ready" ? (session?.idleTimeoutMinutes ?? 0) : 0);

  const signIn = useCallback(
    async (r: LoginResult) => {
      const next: Session = sessionFrom(r);
      sessionStore.set(next);
      sessionStore.markSignedIn();
      sessionStore.lastSchoolCode = r.school.code;
      setEndedMessage(null);
      setSession(next);
      await boot();
    },
    [boot]
  );

  /* The API ends this device's session (the refresh cookie) and clears the cookie */
  const signOut = useCallback(async () => {
    await signOutDevice();
    setEndedMessage(null);
  }, []);

  const keys = useMemo(() => {
    const set = new Set<string>();
    for (const m of access?.modules ?? []) for (const r of m.resources) for (const p of r.permissions) set.add(p.key);
    return set;
  }, [access]);

  const owners = useMemo(() => new Set((access?.modules ?? []).filter(m => m.owner).map(m => m.module)), [access]);

  const enabledModules = access?.enabledModules ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      me,
      access,
      endedMessage,
      bootError,
      retryBoot: () => void boot(),
      can: key => keys.has(key),
      canAny: (...k) => k.some(key => keys.has(key)),
      isOwner: module => owners.has(module),
      moduleOn: module => !enabledModules || !ADD_ON_MODULES.includes(module) || enabledModules.includes(module),
      signIn,
      signOut,
      reloadAccess: loadAccess,
      reloadMe: loadMe
    }),
    [
      status,
      session,
      me,
      access,
      endedMessage,
      bootError,
      boot,
      keys,
      owners,
      enabledModules,
      signIn,
      signOut,
      loadAccess,
      loadMe
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <SessionBusyNotice />
    </AuthContext.Provider>
  );
}
