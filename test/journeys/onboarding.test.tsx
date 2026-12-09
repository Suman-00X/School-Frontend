/* Admin console onboarding: the form checks what the API checks (U9); while the school is set
   up the steps show, then the school's own page opens with the invitation, once (U8) */
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OnboardSchoolPage from "@/modules/platform/pages/OnboardSchoolPage";
import SchoolDetailPage from "@/modules/platform/pages/SchoolDetailPage";
import { http, list, ok, server, url } from "../setup/server";
import { renderScreen } from "../setup/render";

const CATALOGUE = [
  { key: "academics", label: "Academics", description: "", core: true },
  { key: "library", label: "Library", description: "", core: false }
];
const SCHOOL = {
  id: "school-9",
  code: "GVS",
  name: "Green Valley School",
  status: "ACTIVE",
  suspendedAt: null,
  deletion: null,
  modules: ["academics", "library"],
  studentCount: 850,
  createdAt: "2026-12-09T10:00:00.000Z",
  moduleStates: [
    { key: "academics", label: "Academics", core: true, enabled: true },
    { key: "library", label: "Library", core: false, enabled: true }
  ],
  profile: null,
  admins: [],
  enrolledStudents: 0,
  suspensionReason: null,
  formerCodes: []
};
const INVITATION = {
  userId: "u-admin",
  expiresAt: "2026-12-16T10:00:00.000Z",
  sentTo: { email: true, sms: false },
  sent: true,
  emailProblem: null
};

function open(onPost: () => Response) {
  const posted: unknown[] = [];
  server.use(
    http.get(url("/platform/modules"), () => ok(CATALOGUE)),
    http.get(url("/platform/schools/code-availability"), ({ request }) =>
      ok({ code: new URL(request.url).searchParams.get("code"), available: true })
    ),
    http.post(url("/platform/schools"), async ({ request }) => {
      posted.push(await request.json());
      return onPost();
    }),
    http.get(url("/platform/schools/school-9"), () => ok(SCHOOL)),
    http.get(url("/platform/*"), () => list([]))
  );
  const view = renderScreen(<OnboardSchoolPage />, {
    route: "/adminConsole/tenants/new",
    path: "/adminConsole/tenants/new",
    routes: [{ path: "/adminConsole/tenants/:schoolId", element: <SchoolDetailPage /> }]
  });
  return { ...view, posted };
}

async function fill(user: ReturnType<typeof open>["user"], over: { name?: string; phone?: string } = {}) {
  await user.type(await screen.findByLabelText(/^School name/), over.name ?? "Green Valley School");
  await user.type(screen.getByLabelText(/^Number of students/), "850");
  await user.type(screen.getByLabelText(/^Contact email/), "office@gvs.school");
  await user.type(screen.getByLabelText(/^Contact phone/), over.phone ?? "+91 20 1234 5678");
  await user.type(screen.getByLabelText(/^Address/), "12 Lake Road, Pune");
  await user.type(screen.getByLabelText(/^First name/), "Asha");
  await user.type(screen.getByLabelText(/^Last name/), "Rao");
  await user.type(screen.getByLabelText(/^Email/), "principal@gvs.school");
}

describe("onboarding a school", () => {
  it("flags a one-letter name and a short phone before sending anything", async () => {
    const { user, posted } = open(() => ok({ school: SCHOOL, invitation: INVITATION }, { status: 201 }));
    await fill(user, { name: "G", phone: "12" });
    await user.click(await screen.findByRole("button", { name: "Onboard school" }));
    expect(await screen.findByText("School name must be at least 2 characters")).toBeInTheDocument();
    expect(screen.getByText("Contact phone must be a valid phone number")).toBeInTheDocument();
    expect(posted).toHaveLength(0);
  });

  it("opens the school's page with the invitation once it is onboarded", async () => {
    const { user, router, posted } = open(() =>
      ok({ school: SCHOOL, invitation: INVITATION }, { status: 201, message: "Green Valley School is ready" })
    );
    await fill(user);
    await user.click(await screen.findByRole("button", { name: "Onboard school" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/adminConsole/tenants/school-9"));
    expect(posted).toHaveLength(1);
    expect(await screen.findByText("Invitation sent")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Onboard another school" })).toBeInTheDocument();
    /* Taken out of the history entry: a reload shows the page without it */
    await waitFor(() => expect(router.state.location.state).toBeNull());
    expect(screen.getByText("Invitation sent")).toBeInTheDocument();
  });
});
