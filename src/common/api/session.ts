/* The signed-in session (AUD-044). The access token lives in this page's memory only; the
   refresh token is an httpOnly cookie the API sets, which no script can read. After a reload
   the page asks the API for a new access token (the cookie goes along on its own).

   localStorage keeps no token and no identifier of the signed-in person: only a marker that
   this device was signed in (so a reload knows to try the cookie, and other tabs hear about
   sign-in and sign-out), and the time of the last activity (shared by the tabs for the
   inactivity sign-out, AUD-128). Signing out forgets the device's traces (forgetDevice). */

export type SessionUser = {
  id: string;
  firstName: string;
  lastName: string;
  /* null for a family account that signs in by mobile number or username (AUD-013) */
  email: string | null;
  role: string;
};

export type SchoolRef = { id: string; name: string; code: string };

export type Session = {
  accessToken: string;
  /* epoch ms */
  accessExpiresAt: number;
  /* epoch ms: when this access token was issued */
  refreshedAt: number;
  /* Signed out after this many minutes without activity; 0: never */
  idleTimeoutMinutes: number;
  user: SessionUser;
  school: SchoolRef;
};

/* The marker other tabs listen to: a sign-in id (a time), never a token */
export const SIGNED_IN_KEY = "school.signedIn";
const ACTIVITY_KEY = "school.lastActivity";
/* Where earlier versions kept the whole session, refresh token included */
const LEGACY_SESSION_KEY = "school.session";
const SCHOOL_CODE_KEY = "school.lastSchoolCode";
const SIGN_IN_METHOD_KEY = "school.signInMethod";
/* Per-person choices forgotten at sign-out: the picked academic year, and every key under
   "school.user." (and the remembered child of earlier versions) */
const FORGET_KEYS = [SIGNED_IN_KEY, ACTIVITY_KEY, LEGACY_SESSION_KEY, SCHOOL_CODE_KEY, "school.academicYearId"];
const FORGET_PREFIXES = ["school.user.", "school.portal.student."];

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the session lives for this page only */
  }
};

let memory: Session | null = null;
let activityHere = 0;

export const sessionStore = {
  get(): Session | null {
    return memory;
  },
  set(session: Session) {
    memory = session;
  },
  clear() {
    memory = null;
  },

  /* Signed in on this page: other tabs hear it and pick up the new session from the cookie */
  markSignedIn() {
    write(SIGNED_IN_KEY, String(Date.now()));
    this.noteActivity();
  },
  /* Was this device signed in when the page was last open? (then the cookie may still work) */
  maybeSignedIn() {
    return Boolean(read(SIGNED_IN_KEY) || read(LEGACY_SESSION_KEY));
  },
  /* A refresh token an earlier version left in localStorage: handed over once (the API moves
     it into the cookie), and removed from storage at once */
  takeLegacyRefreshToken(): string | null {
    const raw = read(LEGACY_SESSION_KEY);
    if (!raw) return null;
    write(LEGACY_SESSION_KEY, null);
    try {
      const token = (JSON.parse(raw) as { refreshToken?: unknown }).refreshToken;
      return typeof token === "string" && token ? token : null;
    } catch {
      return null;
    }
  },
  /* Signed out: nothing of the person stays on the device (sign-in method stays: it names no one) */
  forgetDevice() {
    memory = null;
    activityHere = 0;
    for (const key of FORGET_KEYS) write(key, null);
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && FORGET_PREFIXES.some(prefix => key.startsWith(prefix))) localStorage.removeItem(key);
      }
    } catch {
      /* storage blocked: nothing was kept */
    }
  },

  /* Activity (a click, key press, scroll) in any tab, for the inactivity sign-out */
  noteActivity(at = Date.now()) {
    activityHere = at;
    write(ACTIVITY_KEY, String(at));
  },
  lastActivity() {
    return Math.max(activityHere, Number(read(ACTIVITY_KEY)) || 0);
  },

  /* Remembered on the device for the sign-in form (convenience only; forgotten at sign-out) */
  get lastSchoolCode() {
    return read(SCHOOL_CODE_KEY) ?? "";
  },
  set lastSchoolCode(code: string) {
    write(SCHOOL_CODE_KEY, code);
  },
  /* The sign-in tab used last on this device ("email" or "mobile"): families come back to the code */
  lastSignInMethod(): "email" | "mobile" {
    return read(SIGN_IN_METHOD_KEY) === "mobile" ? "mobile" : "email";
  },
  rememberSignInMethod(method: "email" | "mobile") {
    write(SIGN_IN_METHOD_KEY, method);
  }
};
