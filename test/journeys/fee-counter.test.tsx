/* AUD-024: the fee counter (FI-08): take a payment, and the duplicate-payment warning (AUD-012,
   BUG-6: Cancel is the safe default) */
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CounterPage from "@/modules/finance/payments/pages/CounterPage";
import { fail, http, list, ok, server, url } from "../setup/server";
import { person, renderScreen } from "../setup/render";

const STUDENT = {
  id: "s1",
  userId: "u-s1",
  studentCode: "STU-1",
  admissionNumber: "ADM-101",
  user: { id: "u-s1", firstName: "Tara", lastName: "Iyer" }
};
const INVOICE = {
  id: "inv1",
  invoiceNumber: "INV26-000001",
  studentId: "s1",
  academicYearId: "year-2026",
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
  lines: [],
  installment: { id: "q1", name: "Term 1", sequence: 1, dueDate: "2026-11-15", sharePercent: 50 },
  plan: null,
  structure: null,
  student: null
};
const STATEMENT = {
  studentId: "s1",
  academicYearId: "year-2026",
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
  refunds: []
};
const PAYMENT = {
  id: "p1",
  receiptNumber: "RCPT26-000053",
  invoiceId: "inv1",
  amount: 4400,
  method: "CASH",
  balanceAfter: 0,
  excessAmount: 0,
  status: "SUCCEEDED"
};
/* A function: a Response body can be read once */
const duplicate = () =>
  fail(409, "This payment repeats one recorded a moment ago", {
    code: "CONFLICT",
    details: [
      {
        field: "confirmDuplicate",
        message: "repeats an earlier payment",
        duplicateOf: { receiptNumber: "RCPT26-000052", amount: 4400, method: "CASH" }
      }
    ]
  });

const PERMISSIONS = [
  "finance.payments.create",
  "finance.payments.read",
  "finance.settings.read",
  "users.students.read",
  "academics.academicYears.read"
];

function counterApi(onPayment: (body: Record<string, unknown>, headers: Headers) => Response) {
  const posts: Record<string, unknown>[] = [];
  server.use(
    http.get(url("/finance/students/s1/statement"), () => ok(STATEMENT)),
    http.get(url("/users/students/s1"), () => ok(STUDENT)),
    http.get(url("/users/students"), () => list([STUDENT])),
    http.get(url("/finance/settings"), () =>
      ok({
        refundApprovalLimit: 0,
        paymentBackdateDays: 7,
        today: "2026-12-05",
        earliestPaymentDate: "2026-11-28",
        updatedBy: null,
        updatedAt: null
      })
    ),
    http.post(url("/finance/invoices/inv1/payments"), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      posts.push(body);
      return onPayment(body, request.headers);
    })
  );
  return posts;
}

/* The counter opened from an invoice, ready to collect */
async function openCounter() {
  const view = renderScreen(<CounterPage />, {
    route: "/finance/counter?studentId=s1&invoiceId=inv1",
    path: "/finance/counter",
    as: person("ACCOUNTANT"),
    permissions: PERMISSIONS
  });
  expect(await screen.findByText("Collect for INV26-000001")).toBeInTheDocument();
  return view;
}

describe("fee counter", () => {
  it("takes the invoice's balance in cash and shows the receipt", async () => {
    let key: string | null = null;
    const posts = counterApi((_body, headers) => {
      key = headers.get("idempotency-key");
      return ok(PAYMENT, { status: 201, message: "Payment received. Receipt RCPT26-000053" });
    });
    const { user } = await openCounter();
    expect(screen.getByLabelText(/Amount received/)).toHaveValue("4400");
    await user.click(screen.getByRole("button", { name: "Record payment" }));

    expect(await screen.findByText("Payment received. Receipt RCPT26-000053")).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ amount: 4400, method: "CASH" });
    expect(posts[0].reference).toBeUndefined();
    expect(key).toBeTruthy();
    expect(screen.getByText(/This invoice is now paid/)).toBeInTheDocument();
  });

  it("checks the amount and the reference before sending", async () => {
    const posts = counterApi(() => ok(PAYMENT, { status: 201 }));
    const { user } = await openCounter();
    const amount = screen.getByLabelText(/Amount received/);
    await user.clear(amount);
    await user.type(amount, "5000");
    await user.click(screen.getByRole("button", { name: "UPI" }));
    await user.click(screen.getByRole("button", { name: "Record payment" }));

    expect(await screen.findByText("At most the balance, ₹4,400.00")).toBeInTheDocument();
    expect(screen.getByText("Enter the upi transaction id")).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  it("asks before recording a payment twice, with Cancel focused so Enter doesn't record it", async () => {
    const posts = counterApi(body =>
      body.confirmDuplicate
        ? ok(
            { ...PAYMENT, receiptNumber: "RCPT26-000054" },
            { status: 201, message: "Payment received. Receipt RCPT26-000054" }
          )
        : duplicate()
    );
    const { user } = await openCounter();
    await user.click(screen.getByRole("button", { name: "Record payment" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Record this payment again?" });
    expect(within(dialog).getByText(/receipt RCPT26-000052/)).toBeInTheDocument();
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus());
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(posts).toHaveLength(1);
    expect(screen.getByText("This payment repeats one recorded a moment ago")).toBeInTheDocument();

    /* The family really paid twice */
    await user.click(screen.getByRole("button", { name: "Record payment" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Record another payment" })
    );
    expect(await screen.findByText("Payment received. Receipt RCPT26-000054")).toBeInTheDocument();
    expect(posts).toHaveLength(3);
    expect(posts[2]).toMatchObject({ confirmDuplicate: true, amount: 4400 });
  });
});
