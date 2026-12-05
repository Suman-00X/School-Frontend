/* AUD-024: taking a register (AC-09) and the unsaved-changes guard (AUD-030) */
import { screen, waitFor, within } from "@testing-library/react";
import { Link } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { RegisterEditor } from "@/modules/academics/attendance/components/RegisterEditor";
import { http, ok, server, url } from "../setup/server";
import { person, renderScreen } from "../setup/render";

const DAY = {
  section: { id: "sec-8b", sectionName: "B", className: "Class 8" },
  date: "2026-12-04",
  mode: "DAILY",
  kind: "DAY",
  periodNumber: null,
  taken: false,
  takenAt: null,
  version: null,
  takenBy: null,
  takenByName: null,
  substitute: false,
  free: null,
  locked: false,
  editableUntil: "2026-12-06",
  lockOverride: null,
  registers: [],
  students: [
    { studentId: "s1", rollNumber: "8B-01", firstName: "Tara", lastName: "Iyer", status: null, remarks: null },
    { studentId: "s2", rollNumber: "8B-02", firstName: "Arjun", lastName: "Rao", status: null, remarks: null }
  ]
};
const POLICY = { editWindowDays: 2, overrideRoles: ["ADMIN"], mode: "DAILY" };
const RESULT = {
  created: true,
  overridden: false,
  session: {
    id: "r1",
    label: "Day",
    kind: "DAY",
    periodNumber: 0,
    substitute: false,
    takenBy: "user-teacher",
    takenByName: "Teacher Tester"
  },
  summary: {
    rosterSize: 2,
    marked: 2,
    unmarked: 0,
    counts: { PRESENT: 1, ABSENT: 1, LATE: 0, HALF_DAY: 0, EXCUSED: 0 }
  }
};

function registerApi() {
  const saved: Record<string, unknown>[] = [];
  server.use(
    http.get(url("/academics/attendance/register"), ({ request }) => {
      const q = new URL(request.url).searchParams;
      expect(Object.fromEntries(q)).toMatchObject({ sectionId: "sec-8b", date: "2026-12-04", kind: "DAY" });
      return ok(DAY);
    }),
    http.get(url("/academics/attendance/policy"), () => ok(POLICY)),
    http.post(url("/academics/attendance"), async ({ request }) => {
      saved.push((await request.json()) as Record<string, unknown>);
      return ok(RESULT, { status: 201, message: "Attendance saved for Class 8-B: 1 present, 1 absent" });
    })
  );
  return saved;
}

function Screen() {
  return (
    <>
      <Link to="/elsewhere">Go elsewhere</Link>
      <RegisterEditor sectionId="sec-8b" date="2026-12-04" kind="DAY" title="Day · Class 8-B" canRecord />
    </>
  );
}

const open = () =>
  renderScreen(<Screen />, {
    route: "/academics/attendance",
    path: "/academics/attendance",
    routes: [{ path: "/elsewhere", element: <h1>Elsewhere</h1> }],
    as: person("TEACHER"),
    permissions: ["academics.attendance.read", "academics.attendance.record"]
  });

const row = (name: string) => screen.getByRole("row", { name: new RegExp(name) });

describe("attendance register", () => {
  it("marks everyone present, one absent with a remark, and saves the register", async () => {
    const saved = registerApi();
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: /Mark all present/ }));
    expect(screen.getByText("2 of 2 marked")).toBeInTheDocument();
    await user.click(within(row("Arjun Rao")).getByRole("button", { name: /Absent/ }));
    await user.type(within(row("Arjun Rao")).getByRole("textbox", { name: "Remark" }), "Fever");
    await user.click(screen.getByRole("button", { name: "Save register" }));

    expect(await screen.findByText("Attendance saved for Class 8-B: 1 present, 1 absent")).toBeInTheDocument();
    expect(saved).toEqual([
      {
        sectionId: "sec-8b",
        date: "2026-12-04",
        kind: "DAY",
        version: null,
        records: [
          { studentId: "s1", status: "PRESENT" },
          { studentId: "s2", status: "ABSENT", remarks: "Fever" }
        ]
      }
    ]);
  });

  it("says to mark someone before saving an empty register", async () => {
    const saved = registerApi();
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: "Save register" }));
    expect(await screen.findByText("Mark at least one student.")).toBeInTheDocument();
    expect(saved).toHaveLength(0);
  });

  it("asks before leaving with unsaved marks, and lets you leave once saved", async () => {
    registerApi();
    const { user, router } = open();
    await user.click(await screen.findByRole("button", { name: /Mark all present/ }));

    await user.click(screen.getByRole("link", { name: "Go elsewhere" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await user.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe("/academics/attendance");
    expect(screen.getByText("2 of 2 marked")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save register" }));
    await screen.findByText(/Attendance saved/);
    await user.click(screen.getByRole("link", { name: "Go elsewhere" }));
    expect(await screen.findByRole("heading", { name: "Elsewhere" })).toBeInTheDocument();
  });

  it("discards the marks when the person chooses to leave anyway", async () => {
    const saved = registerApi();
    const { user } = open();
    await user.click(await screen.findByRole("button", { name: /Mark all present/ }));
    await user.click(screen.getByRole("link", { name: "Go elsewhere" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Discard changes" }));
    expect(await screen.findByRole("heading", { name: "Elsewhere" })).toBeInTheDocument();
    expect(saved).toHaveLength(0);
  });
});
