/* AUD-024: the parent portal: a child's fees (PO-06, BUG-5: no Pay without a payment gateway)
   and leave (PO-14: apply and cancel) */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PortalLayout } from "@/modules/portal/shared/components/PortalLayout";
import FeesPage from "@/modules/portal/fees/pages/FeesPage";
import LeavePage from "@/modules/portal/leave/pages/LeavePage";
import { fail, http, list, ok, server, url } from "../setup/server";
import { person, renderScreen } from "../setup/render";
import { choose } from "../setup/ui";

const CHILD = {
  id: "s1",
  userId: "u-s1",
  studentCode: "STU-1",
  admissionNumber: "ADM-101",
  firstName: "Tara",
  lastName: "Iyer",
  current: {
    academicYearId: "year-2026",
    sectionId: "sec-8b",
    section: "Class 8-B",
    rollNumber: "8B-01",
    status: "ACTIVE"
  },
  years: [
    {
      academicYearId: "year-2026",
      yearName: "2026-27",
      isCurrent: true,
      section: "Class 8-B",
      rollNumber: "8B-01",
      status: "ACTIVE"
    }
  ]
};
const INVOICE = {
  id: "inv1",
  invoiceNumber: "INV26-000001",
  issueDate: "2026-11-01",
  dueDate: "2026-11-15",
  subtotal: 4400,
  discount: 0,
  lateFee: 0,
  total: 4400,
  amountPaid: 0,
  balance: 4400,
  status: "ISSUED",
  isOverdue: true,
  notes: null,
  cancelReason: null,
  lateFeeWaiver: null,
  installment: { id: "q1", name: "Term 1", dueDate: "2026-11-15" },
  lines: []
};
const statement = (onlinePayments: boolean) => ({
  studentId: "s1",
  academicYearId: "year-2026",
  currency: "INR",
  installmentPlan: null,
  concessions: [],
  totals: {
    gross: 4400,
    concessions: 0,
    lateFees: 0,
    lateFeesWaived: 0,
    billed: 4400,
    paid: 0,
    refunded: 0,
    balance: 4400,
    overdue: 4400
  },
  credit: { balance: 0 },
  invoices: [INVOICE],
  payments: [],
  refunds: [],
  creditEntries: [],
  onlinePayments
});

const PERMISSIONS = [
  "portal.learning.students",
  "portal.fees.read",
  "portal.fees.pay",
  "portal.leaveRequests.read",
  "portal.leaveRequests.apply",
  "portal.leaveRequests.cancel"
];

/* The child's pages inside the portal layout, as the app mounts them */
function openPortal(page: "fees" | "leave") {
  server.use(http.get(url("/me/students"), () => ok([CHILD])));
  return renderScreen(<h1>Home</h1>, {
    route: `/me/students/s1/${page}`,
    routes: [
      {
        path: "/me/students/:studentId",
        element: <PortalLayout />,
        children: [
          { path: "fees", element: <FeesPage /> },
          { path: "leave", element: <LeavePage /> }
        ]
      }
    ],
    as: person("PARENT"),
    permissions: PERMISSIONS
  });
}

describe("portal fees", () => {
  it("offers to pay a due invoice online when the school takes online payments", async () => {
    server.use(http.get(url("/me/students/s1/fees"), () => ok(statement(true))));
    const { user } = openPortal("fees");
    await user.click(await screen.findByRole("button", { name: "Pay ₹4,400.00" }));
    const dialog = await screen.findByRole("dialog", { name: "Pay INV26-000001" });
    expect(within(dialog).getByRole("button", { name: "Pay ₹4,400.00" })).toBeInTheDocument();
    expect(screen.queryByText("Pay at the school's fee counter")).not.toBeInTheDocument();
  });

  it("points to the fee counter instead of Pay when the school has no payment gateway", async () => {
    server.use(http.get(url("/me/students/s1/fees"), () => ok(statement(false))));
    openPortal("fees");
    expect(await screen.findByText("Pay at the school's fee counter")).toBeInTheDocument();
    expect(screen.getByText("INV26-000001")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pay/ })).not.toBeInTheDocument();
  });

  it("hides Pay for the session once a payment meets a gateway that is not set up", async () => {
    server.use(
      http.get(url("/me/students/s1/fees"), () => ok(statement(true))),
      http.post(url("/me/students/s1/invoices/inv1/payment-orders"), () =>
        fail(422, "Online payments are not set up for this school")
      )
    );
    const { user } = openPortal("fees");
    await user.click(await screen.findByRole("button", { name: "Pay ₹4,400.00" }));
    const dialog = await screen.findByRole("dialog", { name: "Pay INV26-000001" });
    await user.click(within(dialog).getByRole("button", { name: "Pay ₹4,400.00" }));
    expect(await within(dialog).findByText("Online payments are not set up for this school")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("Pay at the school's fee counter")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pay/ })).not.toBeInTheDocument();
  });
});

const LEAVE = {
  id: "lr1",
  academicYearId: "year-2026",
  studentId: "s1",
  sectionId: "sec-8b",
  fromDate: "2026-12-10",
  toDate: "2026-12-11",
  session: "FULL_DAY",
  days: 2,
  reasonCategory: "FAMILY",
  reason: "Cousin's wedding",
  status: "PENDING",
  requestedBy: "user-parent",
  requester: null,
  decidedAt: null,
  decider: null,
  decisionNote: null,
  cancelledAt: null,
  canceller: null,
  cancelReason: null,
  student: null,
  section: null,
  createdAt: "2026-12-01T09:00:00Z",
  canCancel: true
};

function leaveApi() {
  const applied: Record<string, unknown>[] = [];
  const cancelled: Record<string, unknown>[] = [];
  server.use(
    http.get(url("/me/students/s1/leave-requests"), () => list([LEAVE])),
    http.post(url("/me/students/s1/leave-requests"), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      applied.push(body);
      return ok(
        { ...LEAVE, id: "lr2", ...body, days: 0.5 },
        { status: 201, message: "Leave applied for Tara Iyer: waiting for the class teacher" }
      );
    }),
    http.post(url("/me/students/s1/leave-requests/lr1/cancellation"), async ({ request }) => {
      cancelled.push((await request.json()) as Record<string, unknown>);
      return ok({ ...LEAVE, status: "CANCELLED", canCancel: false }, { message: "Leave cancelled" });
    })
  );
  return { applied, cancelled };
}

describe("portal leave", () => {
  it("applies for half a day's leave with a reason", async () => {
    const { applied } = leaveApi();
    const { user } = openPortal("leave");
    expect(await screen.findByText("Cousin's wedding")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply for leave" }));
    const drawer = await screen.findByRole("dialog", { name: /Apply for leave/ });

    /* Nothing chosen: says what is missing, sends nothing */
    await user.click(within(drawer).getByRole("button", { name: "Apply" }));
    expect(await within(drawer).findByText("Tell the class teacher a little more")).toBeInTheDocument();
    /* U12: the error says what is wrong, not the placeholder again */
    expect(within(drawer).getByText("Reason is required")).toBeInTheDocument();
    expect(within(drawer).getAllByText("Choose a reason")).toHaveLength(1);
    expect(applied).toHaveLength(0);

    await user.click(within(drawer).getByRole("radio", { name: /Half a day/ }));
    fireEvent.change(within(drawer).getByLabelText(/^Day/), { target: { value: "2026-12-08" } });
    await user.click(within(drawer).getByRole("radio", { name: /Afternoon/ }));
    await choose(user, "Reason", "Doctor or hospital visit");
    await user.type(within(drawer).getByRole("textbox", { name: /Note for the class teacher/ }), "Dentist at 2 pm");
    await user.click(within(drawer).getByRole("button", { name: "Apply" }));

    expect(await screen.findByText("Leave applied for Tara Iyer: waiting for the class teacher")).toBeInTheDocument();
    expect(applied).toEqual([
      {
        fromDate: "2026-12-08",
        toDate: "2026-12-08",
        session: "AFTERNOON",
        reasonCategory: "MEDICAL",
        reason: "Dentist at 2 pm"
      }
    ]);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Apply for leave/ })).not.toBeInTheDocument());
  });

  it("cancels a waiting request with a reason", async () => {
    const { cancelled } = leaveApi();
    const { user } = openPortal("leave");
    const row = (await screen.findByText("Cousin's wedding")).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: "Cancel" }));
    const dialog = await screen.findByRole("dialog", { name: /Cancel the leave on/ });
    await user.type(within(dialog).getByRole("textbox", { name: /Reason/ }), "Wedding postponed");
    await user.click(within(dialog).getByRole("button", { name: "Cancel leave" }));
    expect(await screen.findByText("Leave cancelled")).toBeInTheDocument();
    expect(cancelled).toEqual([{ reason: "Wedding postponed" }]);
  });
});
