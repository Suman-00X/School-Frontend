/* Renders a real screen the way the app does (query cache, session, academic year, toasts,
   confirms, a data router with the unsaved-changes blocker) for one signed-in person. The
   person's profile, access and the school's years come from MSW like any other call. */
import type { ReactElement, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider, type RouteObject } from "react-router-dom";
import { sessionStore, type AcademicYear, type AccessView } from "@/common/api";
import { AuthProvider, RequireAuth } from "@/common/auth";
import { AcademicYearProvider } from "@/common/academic-year/AcademicYearProvider";
import { ConfirmProvider, ToastProvider, UnsavedChangesBlocker } from "@/common/ui";
import { http, list, ok, server, url } from "./server";

export const YEAR: AcademicYear = {
  id: "year-2026",
  yearName: "2026-27",
  startDate: "2026-04-01",
  endDate: "2027-03-31",
  isCurrent: true,
  archivedAt: null
};
export const SCHOOL = { id: "school-1", name: "Test School", code: "TST" };

export type Person = { id: string; firstName: string; lastName: string; email: string; role: string };
export const person = (role: string, over: Partial<Person> = {}): Person => ({
  id: `user-${role.toLowerCase()}`,
  firstName: role[0] + role.slice(1).toLowerCase(),
  lastName: "Tester",
  email: `${role.toLowerCase()}@school.test`,
  role,
  ...over
});

/* The access view the shell reads: one resource per permission key */
export const accessView = (keys: string[], owners: string[] = []): AccessView => {
  const modules = new Map<string, AccessView["modules"][number]>();
  for (const key of keys) {
    const [module, resource] = key.split(".");
    const m = modules.get(module) ?? { module, label: module, owner: owners.includes(module), resources: [] };
    m.resources.push({
      resource,
      label: resource,
      permissions: [{ key, action: key.split(".").at(-1)!, label: key, sources: [{ type: "ROLE" }] }]
    });
    modules.set(module, m);
  }
  return { asOf: "2026-12-05", modules: [...modules.values()], assignments: [] };
};

/* A session for this person in the page's memory, as after signing in (the refresh token is a
   cookie the page never sees) */
export function signInAs(user: Person, { idleTimeoutMinutes = 0 }: { idleTimeoutMinutes?: number } = {}) {
  sessionStore.set({
    accessToken: `access-${user.id}`,
    accessExpiresAt: Date.now() + 15 * 60_000,
    refreshedAt: Date.now(),
    idleTimeoutMinutes,
    user,
    school: SCHOOL
  });
  sessionStore.markSignedIn();
}

/* /me, the access view and the academic years for this person */
export function answerProfile(
  user: Person,
  permissions: string[],
  { years = [YEAR], profile = null }: { years?: AcademicYear[]; profile?: unknown } = {}
) {
  server.use(
    http.get(url("/me"), () =>
      ok({
        role: user.role,
        account: {
          ...user,
          middleName: null,
          phone: null,
          gender: null,
          dob: null,
          address: null,
          status: "ACTIVE",
          passwordChangedAt: null,
          lastLoginAt: null
        },
        profile
      })
    ),
    http.get(url("/administration/access/me/access"), () => ok(accessView(permissions))),
    http.get(url("/academics/academic-years"), () => list(years))
  );
}

export const testQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000, refetchOnWindowFocus: false },
      mutations: { retry: false, networkMode: "always" }
    }
  });

export function Providers({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>
        <AcademicYearProvider>
          <ToastProvider>
            <ConfirmProvider>{children}</ConfirmProvider>
          </ToastProvider>
        </AcademicYearProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Shell() {
  return (
    <>
      <UnsavedChangesBlocker />
      <Outlet />
    </>
  );
}

type Options = {
  /* The address to open */
  route?: string;
  /* The route pattern the screen is mounted at (params come from `route`) */
  path?: string;
  /* Other screens reachable from it (to check navigation) */
  routes?: RouteObject[];
  /* Signed in as this person with these permissions; null: signed out */
  as?: Person | null;
  permissions?: string[];
  client?: QueryClient;
  /* The page at /sign-in (default: a stand-in heading) */
  signInPage?: ReactElement;
};

export function renderScreen(
  ui: ReactElement,
  {
    route = "/",
    path = "/",
    routes = [],
    as = person("ADMIN"),
    permissions = [],
    client = testQueryClient(),
    signInPage = <h1>Sign in</h1>
  }: Options = {}
) {
  if (as) {
    signInAs(as);
    answerProfile(as, permissions);
  }
  const router = createMemoryRouter(
    [
      {
        element: <Shell />,
        children: [
          { element: <RequireAuth />, children: [{ path, element: ui }, ...routes] },
          { path: "/sign-in", element: signInPage }
        ]
      }
    ],
    { initialEntries: [route] }
  );
  const user = userEvent.setup();
  const view = render(
    <Providers client={client}>
      <RouterProvider router={router} />
    </Providers>
  );
  return { ...view, user, router, client };
}
