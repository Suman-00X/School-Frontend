/* AUD-024: the API client, the session and the route guards */
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { api, onClientEvent, sessionStore } from "@/common/api";
import { RequirePermission } from "@/common/auth";
import { fail, http, ok, server, url } from "../setup/server";
import { person, renderScreen, signInAs } from "../setup/render";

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

  it("refreshes an expired token once and repeats the call", async () => {
    signInAs(person("ADMIN"));
    let refreshes = 0;
    server.use(
      http.get(url("/me/notifications"), ({ request }) =>
        request.headers.get("authorization") === "Bearer fresh-token" ? ok([]) : fail(401, "Token expired")
      ),
      http.post(url("/auth/refresh"), async ({ request }) => {
        refreshes++;
        expect(await request.json()).toEqual({ refreshToken: "refresh-user-admin" });
        return ok({ accessToken: "fresh-token", refreshToken: "refresh-2", expiresIn: 900, user: {} });
      })
    );
    await expect(api.get("/me/notifications")).resolves.toMatchObject({ data: [] });
    expect(refreshes).toBe(1);
    expect(sessionStore.get()?.refreshToken).toBe("refresh-2");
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
