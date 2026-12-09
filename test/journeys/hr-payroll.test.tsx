/* Browser-test findings on HR and payroll (2026-12): deleting a record (B11), the first payroll
   month (B12), a finalized month's register (U16, A5, U32), unmarked days (U17) and salary
   components in use (U22) */
import { screen, waitFor, within } from "@testing-library/react";
import { useNavigate } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { api } from "@/common/api";
import { DeleteRecordButton } from "@/common/components/delete-record";
import { useApiGet } from "@/common/hooks";
import { monthLabel, todayIso } from "@/common/utils/format";
import { addMonths, monthOf } from "@/common/utils/dates";
import { ComponentsPanel } from "@/modules/hr/payroll/components/ComponentsPanel";
import { RunPayrollDialog } from "@/modules/hr/payroll/components/RunPayrollDialog";
import PayrollRunDetailPage from "@/modules/hr/payroll/pages/PayrollRunDetailPage";
import { RegisterPanel } from "@/modules/hr/staff-attendance/components/RegisterPanel";
import { fail, http, list, ok, server, url } from "../setup/server";
import { renderScreen } from "../setup/render";
import { selectTrigger } from "../setup/ui";

function ThingPage() {
  const navigate = useNavigate();
  const thing = useApiGet<{ id: string; name: string }>("/things/t1");
  if (thing.error) return <h1>Not found</h1>;
  return (
    <div>
      <h1>{thing.data?.name ?? "Loading"}</h1>
      <DeleteRecordButton
        what="the thing"
        path="/things/t1"
        remove={() => api.delete<null>("/things/t1")}
        invalidate={["/things"]}
        onDeleted={() => navigate("/things")}
      />
    </div>
  );
}

describe("Deleting a record from its own page (B11)", () => {
  it("says so, goes back to the list and never fetches the deleted record again", async () => {
    let gone = false;
    let reads = 0;
    server.use(
      http.get(url("/things/t1"), () => {
        reads++;
        return gone ? fail(404, "Thing not found") : ok({ id: "t1", name: "Thing one" });
      }),
      http.delete(url("/things/t1"), () => {
        gone = true;
        return ok(null, { message: "Thing one deleted" });
      })
    );
    const { user, router, client } = renderScreen(<ThingPage />, {
      route: "/things/t1",
      path: "/things/:id",
      routes: [{ path: "/things", element: <h1>Things</h1> }]
    });

    expect(await screen.findByRole("heading", { name: "Thing one" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("heading", { name: "Things" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/things");
    expect(await screen.findByText("Thing one deleted")).toBeInTheDocument();
    expect(screen.queryByText("Not found")).not.toBeInTheDocument();
    expect(reads).toBe(1);
    await waitFor(() => expect(client.getQueryCache().find({ queryKey: ["/things/t1", {}] })).toBeUndefined());
  });
});

describe("Run payroll's default month (B12)", () => {
  const thisMonth = monthOf(todayIso());
  const open = (runs: { id: string; month: string; status: string }[]) => {
    server.use(http.get(url("/hr/payroll-runs"), () => list(runs)));
    renderScreen(<RunPayrollDialog open onClose={() => undefined} />);
  };

  it("is this month for the school's first run, not the oldest month offered", async () => {
    open([]);
    await waitFor(() => expect(selectTrigger("Month")).toHaveTextContent(monthLabel(thisMonth)));
  });

  it("is the month after the latest run", async () => {
    open([{ id: "r1", month: addMonths(thisMonth, -3), status: "FINALIZED" }]);
    await waitFor(() => expect(selectTrigger("Month")).toHaveTextContent(monthLabel(addMonths(thisMonth, -2))));
  });
});

describe("Staff register for a finalized payroll month (U16, A5, U32)", () => {
  it("is read-only with a banner, names each remarks box and says when there is no code", async () => {
    const date = todayIso();
    server.use(
      http.get(url("/hr/staff-attendance/register"), () =>
        ok({
          date,
          closure: null,
          payrollFinalized: true,
          summary: { employees: 2, marked: 1, unmarked: 1, counts: {} },
          employees: [
            {
              userId: "u1",
              name: "Asha Rao",
              role: "ADMIN",
              employeeCode: null,
              designation: null,
              department: null,
              status: null,
              checkIn: null,
              checkOut: null,
              remarks: null,
              leaveRequestId: null
            },
            {
              userId: "u2",
              name: "Ravi Kumar",
              role: "TEACHER",
              employeeCode: "TCHR26-0001",
              designation: "Teacher",
              department: null,
              status: "PRESENT",
              checkIn: null,
              checkOut: null,
              remarks: null,
              leaveRequestId: null
            }
          ]
        })
      )
    );
    renderScreen(<RegisterPanel />, {
      route: "/hr/staff-attendance",
      path: "/hr/staff-attendance",
      permissions: ["hr.staffAttendance.read", "hr.staffAttendance.record"]
    });

    expect(await screen.findByText(`Payroll for ${monthLabel(monthOf(date))} is finalized`)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Remarks for Asha Rao" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Remarks for Ravi Kumar" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save register" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark all unmarked as present" })).toBeDisabled();
    expect(screen.getByText("No employee code")).toBeInTheDocument();
  });
});

describe("Unmarked days on a draft payroll (U17)", () => {
  it("warns on the run and in the finalize question", async () => {
    server.use(
      http.get(url("/hr/payroll-runs/r1"), () =>
        ok({
          id: "r1",
          month: "2026-11",
          monthLabel: "November 2026",
          periodStart: "2026-11-01",
          periodEnd: "2026-11-30",
          status: "DRAFT",
          employeeCount: 2,
          totalGross: 1000,
          totalDeductions: 0,
          totalNet: 1000,
          computedAt: "2026-12-01T05:00:00Z",
          finalizedAt: null,
          notes: null,
          createdAt: "2026-12-01T05:00:00Z",
          unmarked: { workingDays: 25, days: 26, employees: 2 }
        })
      ),
      http.get(url("/hr/payroll-runs/r1/payslips"), () => list([]))
    );
    const { user } = renderScreen(<PayrollRunDetailPage />, {
      route: "/hr/payroll-runs/r1",
      path: "/hr/payroll-runs/:runId",
      permissions: ["hr.payrollRuns.read", "hr.payrollRuns.finalize"]
    });

    expect(await screen.findByText("26 days unmarked (2 employees)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Finalize" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "26 days unmarked (2 employees): working days with no attendance mark are paid in full."
    );
  });
});

describe("Removing a salary component in use (U22)", () => {
  it("is off, with the reason, instead of asking and then failing", async () => {
    const component = (id: string, code: string, name: string, usedInRevisions: number) => ({
      id,
      code,
      name,
      kind: "DEDUCTION",
      calculation: "FIXED",
      defaultValue: 200,
      description: null,
      usedInRevisions
    });
    server.use(
      http.get(url("/hr/salary-components"), () =>
        list([component("c1", "PT", "Professional Tax", 3), component("c2", "LWF", "Welfare Fund", 0)])
      )
    );
    renderScreen(<ComponentsPanel />, { permissions: ["hr.salaryComponents.read", "hr.salaryComponents.manage"] });

    const used = await screen.findByRole("button", {
      name: "Remove Professional Tax: used in 3 salary revisions, so it can't be removed"
    });
    expect(used).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove Welfare Fund" })).toBeEnabled();
  });
});
