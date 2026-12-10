/* AUD-024: the API client, the session and the route guards */
import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api, onClientEvent, sessionStore } from "@/common/api";
import { retryDelayMs } from "@/common/api/client";
import { RequirePermission } from "@/common/auth";
import { fail, http, ok, server, url } from "../setup/server";
import { answerProfile, person, renderScreen, SCHOOL, signInAs } from "../setup/render";

describe("API client", () => {
  it("sends the bearer token and the year header, and unwraps the envelope", async () => {
    signInAs(person("ADMIN"));
    let seen: Headers | undefined;
    server.use(
      http.get(url("/academics/classes"), ({ request }) => {
        seen = request.headers;
        expect(new URL(request.url).searchParams.get("limit")).toBe("5");
        return ok([{ id: "c1" }], {
          message: "Classes retrieved",
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 }
        });
      })
    );
    const res = await api.get<{ id: string }[]>(
      "/academics/classes",
      { limit: 5, search: "" },
      { academicYearId: "year-2025" }
    );
    expect(res.data).toEqual([{ id: "c1" }]);
    expect(res.meta?.total).toBe(1);
    expect(res.message).toBe("Classes retrieved");
    expect(seen?.get("authorization")).toBe("Bearer access-user-admin");
    expect(seen?.get("x-academic-year-id")).toBe("year-2025");
  });

  it("refreshes an expired token once from the cookie and repeats the call", async () => {
    signInAs(person("ADMIN"));
    let refreshes = 0;
    server.use(
      http.get(url("/me/notifications"), ({ request }) =>
        request.headers.get("authorization") === "Bearer fresh-token" ? ok([]) : fail(401, "Token expired")
      ),
      http.post(url("/auth/refresh"), async ({ request }) => {
        refreshes++;
        /* AUD-044: no token in the page; the cookie goes along, with the header the API asks for */
        expect(await request.json()).toEqual({});
        expect(request.headers.get("x-session-cookie")).toBe("1");
        return ok({ accessToken: "fresh-token", expiresIn: 900, user: {}, idleTimeoutMinutes: 30 });
      })
    );
    await expect(api.get("/me/notifications")).resolves.toMatchObject({ data: [] });
    expect(refreshes).toBe(1);
    expect(sessionStore.get()?.accessToken).toBe("fresh-token");
    expect(sessionStore.get()?.idleTimeoutMinutes).toBe(30);
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/fresh-token|access-/);
  });

  it("moves a refresh token an older version stored into the cookie, once, and keeps nothing", async () => {
    localStorage.setItem("school.session", JSON.stringify({ accessToken: "old", refreshToken: "legacy-token" }));
    const bodies: unknown[] = [];
    server.use(
      http.post(url("/auth/refresh"), async ({ request }) => {
        bodies.push(await request.json());
        return ok({ accessToken: "moved", expiresIn: 900, user: person("ADMIN"), school: SCHOOL });
      }),
      http.get(url("/me/notifications"), () => ok([]))
    );
    renderScreen(<h1>Home</h1>, { as: null });
    await waitFor(() => expect(sessionStore.get()?.accessToken).toBe("moved"));
    expect(bodies[0]).toEqual({ refreshToken: "legacy-token" });
    expect(localStorage.getItem("school.session")).toBeNull();
    /* The handed-over session counts as signed in: the next reload tries the cookie */
    expect(localStorage.getItem("school.signedIn")).toBeTruthy();
    expect(localStorage.getItem("school.lastSchoolCode")).toBe("TST");
    sessionStore.clear();
    expect(sessionStore.maybeSignedIn()).toBe(true);
  });

  it("keeps the session on a 429 from refresh and tries again after Retry-After", async () => {
    signInAs(person("ADMIN"));
    sessionStore.set({ ...sessionStore.get()!, accessExpiresAt: Date.now() + 5_000 });
    const ended: (string | undefined)[] = [];
    const stop = onClientEvent(e => e.type === "session-ended" && ended.push(e.message));
    let refreshes = 0;
    server.use(
      http.post(url("/auth/refresh"), () =>
        ++refreshes < 3
          ? fail(429, "Too many requests. Please slow down and try again shortly.", { headers: { "Retry-After": "0" } })
          : ok({ accessToken: "after-wait", expiresIn: 900, user: {} })
      ),
      http.get(url("/me/notifications"), () => ok([]))
    );
    await expect(api.get("/me/notifications")).resolves.toMatchObject({ data: [] });
    stop();
    expect(refreshes).toBe(3);
    expect(ended).toEqual([]);
    expect(sessionStore.get()?.accessToken).toBe("after-wait");
  });

  it("gives up after a few busy answers but keeps the session (no sign-out)", async () => {
    signInAs(person("ADMIN"));
    sessionStore.set({ ...sessionStore.get()!, accessExpiresAt: Date.now() + 5_000 });
    const ended: (string | undefined)[] = [];
    const stop = onClientEvent(e => e.type === "session-ended" && ended.push(e.message));
    let refreshes = 0;
    server.use(
      http.post(url("/auth/refresh"), () => {
        refreshes++;
        return fail(503, "Busy", { headers: { "Retry-After": "0" } });
      })
    );
    await expect(api.get("/me/notifications")).rejects.toMatchObject({ status: 503 });
    stop();
    expect(refreshes).toBe(5);
    expect(ended).toEqual([]);
    expect(sessionStore.get()).not.toBeNull();
    expect(localStorage.getItem("school.signedIn")).toBeTruthy();
  });

  it("says it is retrying when a refresh after a reload waits a while", async () => {
    const admin = person("ADMIN");
    answerProfile(admin, []);
    localStorage.setItem("school.signedIn", "1");
    let refreshes = 0;
    server.use(
      http.post(url("/auth/refresh"), () =>
        ++refreshes === 1
          ? fail(429, "Too many requests", { headers: { "Retry-After": "2" } })
          : ok({ accessToken: "after-wait", expiresIn: 900, user: admin, school: SCHOOL })
      )
    );
    renderScreen(<h1>Home</h1>, { as: null });
    expect(await screen.findByText("Too many requests, retrying…", {}, { timeout: 3_000 })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Home" }, { timeout: 3_000 })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Too many requests, retrying…")).not.toBeInTheDocument());
    expect(refreshes).toBe(2);
  });

  it("reads Retry-After as seconds or a date, and backs off without one, within bounds", () => {
    const now = Date.parse("2026-12-10T10:00:00Z");
    expect(retryDelayMs("3", 0, now)).toBe(3_000);
    expect(retryDelayMs("Thu, 10 Dec 2026 10:00:05 GMT", 0, now)).toBe(5_000);
    expect(retryDelayMs(null, 0, now)).toBe(1_000);
    expect(retryDelayMs(null, 2, now)).toBe(4_000);
    expect(retryDelayMs("900", 0, now)).toBe(30_000);
    expect(retryDelayMs("0", 0, now)).toBe(500);
    expect(retryDelayMs("soon", 1, now)).toBe(2_000);
  });

  it("ends the session, saying why, when the refresh is refused", async () => {
    signInAs(person("ADMIN"));
    const ended: (string | undefined)[] = [];
    const stop = onClientEvent(e => e.type === "session-ended" && ended.push(e.message));
    server.use(
      http.get(url("/me/notifications"), () => fail(401, "Token expired")),
      http.post(url("/auth/refresh"), () => fail(401, "You were signed out on another device"))
    );
    await expect(api.get("/me/notifications")).rejects.toMatchObject({ status: 401 });
    stop();
    expect(sessionStore.get()).toBeNull();
    expect(ended).toEqual(["You were signed out on another device"]);
  });

  it("turns an error answer into an ApiError with the field details", async () => {
    signInAs(person("ADMIN"));
    server.use(
      http.post(url("/academics/classes"), () =>
        fail(400, "Invalid request: className is required", {
          code: "VALIDATION_ERROR",
          details: [{ field: "className", message: "is required" }]
        })
      )
    );
    const err = await api.post("/academics/classes", {}).catch(e => e);
    expect(err.status).toBe(400);
    expect(err.isValidation).toBe(true);
    expect(err.fieldErrors().className).toBeTruthy();
  });
});

describe("route guards", () => {
  it("sends a signed-out visitor to sign-in", async () => {
    renderScreen(<h1>Fee counter</h1>, { route: "/finance/counter", path: "/finance/counter", as: null });
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByText("Fee counter")).not.toBeInTheDocument();
  });

  it("opens a page for someone with its permission, and says no access to anyone else", async () => {
    const page = (
      <RequirePermission permission="finance.payments.create">
        <h1>Fee counter</h1>
      </RequirePermission>
    );
    const { unmount } = renderScreen(page, {
      route: "/counter",
      path: "/counter",
      as: person("ACCOUNTANT"),
      permissions: ["finance.payments.create"]
    });
    expect(await screen.findByRole("heading", { name: "Fee counter" })).toBeInTheDocument();
    unmount();

    renderScreen(page, {
      route: "/counter",
      path: "/counter",
      as: person("TEACHER"),
      permissions: ["academics.attendance.mark"]
    });
    await waitFor(() => expect(screen.queryByText("Loading your school…")).not.toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "Fee counter" })).not.toBeInTheDocument();
    expect(screen.getByText(/don.t have access/i)).toBeInTheDocument();
  });

  it("signs out of a session the API no longer accepts while loading the profile", async () => {
    signInAs(person("ADMIN"));
    server.use(
      http.get(url("/me"), () => fail(401, "Token expired")),
      http.get(url("/administration/access/me/access"), () => fail(401, "Token expired")),
      http.post(url("/auth/refresh"), () => fail(401, "Your password was changed. Please sign in again."))
    );
    renderScreen(<h1>Home</h1>, { as: null });
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(sessionStore.get()).toBeNull();
  });
});

describe("signing out and inactivity (AUD-128)", () => {
  it("signs out through the cookie and forgets the device's traces", async () => {
    const admin = person("ADMIN");
    signInAs(admin);
    answerProfile(admin, ["administration.settings.read"]);
    localStorage.setItem("school.lastSchoolCode", "TST");
    localStorage.setItem("school.academicYearId", "year-2025");
    localStorage.setItem("school.user.portalStudent.user-admin", "student-1");
    localStorage.setItem("school.portal.student.user-admin", "student-1");
    localStorage.setItem("school.signInMethod", "mobile");
    let signedOut = 0;
    server.use(
      http.delete(url("/auth/refresh"), ({ request }) => {
        expect(request.headers.get("x-session-cookie")).toBe("1");
        signedOut++;
        return ok(null, { message: "Signed out" });
      })
    );
    const { signOutDevice } = await import("@/common/api");
    await signOutDevice();
    expect(signedOut).toBe(1);
    expect(sessionStore.get()).toBeNull();
    for (const key of [
      "school.lastSchoolCode",
      "school.academicYearId",
      "school.user.portalStudent.user-admin",
      "school.portal.student.user-admin",
      "school.signedIn"
    ])
      expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem("school.signInMethod")).toBe("mobile");
  });

  it("refreshes now and then while the person is active, so the API keeps the session", async () => {
    const teacher = person("TEACHER");
    signInAs(teacher, { idleTimeoutMinutes: 30 });
    answerProfile(teacher, ["academics.attendance.mark"]);
    /* The access token was issued 11 minutes ago (over a third of the limit) */
    sessionStore.set({ ...sessionStore.get()!, refreshedAt: Date.now() - 11 * 60_000 });
    let keptAlive = 0;
    server.use(
      http.post(url("/auth/refresh"), () => {
        keptAlive++;
        return ok({ accessToken: "kept", expiresIn: 900, user: teacher, school: SCHOOL, idleTimeoutMinutes: 30 });
      })
    );
    renderScreen(<h1>Home</h1>, { as: null });
    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    window.dispatchEvent(new Event("keydown"));
    await waitFor(() => expect(sessionStore.get()?.accessToken).toBe("kept"));
    expect(keptAlive).toBe(1);
  });

  it("signs out after the session's minutes without activity", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const teacher = person("TEACHER");
      signInAs(teacher, { idleTimeoutMinutes: 30 });
      answerProfile(teacher, ["academics.attendance.mark"]);
      let signedOut = 0;
      server.use(
        http.delete(url("/auth/refresh"), () => {
          signedOut++;
          return ok(null);
        }),
        http.post(url("/auth/refresh"), () =>
          ok({ accessToken: "kept", expiresIn: 900, user: teacher, school: SCHOOL, idleTimeoutMinutes: 30 })
        )
      );
      const ended: (string | undefined)[] = [];
      const stop = onClientEvent(e => e.type === "session-ended" && ended.push(e.message));
      renderScreen(<h1>Home</h1>, { as: null });
      expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();

      /* Activity keeps it open */
      await act(async () => {
        vi.advanceTimersByTime(20 * 60_000);
        window.dispatchEvent(new Event("pointerdown"));
      });
      await act(async () => {
        vi.advanceTimersByTime(20 * 60_000);
      });
      expect(signedOut).toBe(0);
      expect(screen.getByRole("heading", { name: "Home" })).toBeInTheDocument();

      /* Past the limit since the last activity: the next check (every 15 s) signs out */
      await act(async () => {
        vi.advanceTimersByTime(10 * 60_000 + 20_000);
      });
      expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
      await waitFor(() => expect(ended.length).toBe(1));
      stop();
      expect(ended).toEqual(["You were signed out after 30 minutes without activity. Please sign in again."]);
      expect(signedOut).toBe(1);
      expect(sessionStore.get()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
