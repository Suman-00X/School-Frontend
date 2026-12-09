/* Fee setup: creating an installment plan says so (U13); a new fee structure in a year with
   one plan offers it as the default (U6); Generate invoices shows what it would issue before it
   is confirmed (U7) */
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import InstallmentPlansPage from "@/modules/finance/installment-plans/pages/InstallmentPlansPage";
import { GenerationPreview } from "@/modules/finance/invoices/components/GenerationPreview";
import { StructureSidePanels } from "@/modules/finance/fee-structures/components/StructureSidePanels";
import { useStructureDraft } from "@/modules/finance/fee-structures/hooks/useStructureDraft";
import { http, list, ok, server, url } from "../setup/server";
import { renderScreen } from "../setup/render";

const PLAN = {
  id: "plan-1",
  name: "Termly",
  description: null,
  academicYearId: "year-2026",
  installmentCount: 2,
  inUse: false,
  installments: [
    { id: "i1", name: "Term 1", sequence: 1, dueDate: "2026-04-15", sharePercent: 50 },
    { id: "i2", name: "Term 2", sequence: 2, dueDate: "2026-10-15", sharePercent: 50 }
  ],
  createdAt: "2026-04-01T00:00:00.000Z",
  updatedAt: "2026-04-01T00:00:00.000Z"
};

describe("installment plans", () => {
  it("shows a toast when a plan is created", async () => {
    let created = false;
    server.use(
      http.get(url("/finance/installment-plans"), () => list(created ? [PLAN] : [])),
      http.post(url("/finance/installment-plans"), () => {
        created = true;
        return ok(PLAN, { message: "Installment plan created successfully", status: 201 });
      })
    );
    const { user } = renderScreen(<InstallmentPlansPage />, {
      route: "/finance/installment-plans",
      path: "/finance/installment-plans",
      permissions: ["finance.installmentPlans.read", "finance.installmentPlans.manage"]
    });
    await user.click((await screen.findAllByRole("button", { name: "New plan" }))[0]!);
    await user.type(await screen.findByPlaceholderText("Quarterly"), "Termly");
    fireEvent.change(screen.getByLabelText("Installment 1 due date"), { target: { value: "2026-04-15" } });
    fireEvent.change(screen.getByLabelText("Installment 2 due date"), { target: { value: "2026-10-15" } });
    await user.click(screen.getByRole("button", { name: "Create plan" }));
    expect(await screen.findByText("Installment plan created successfully")).toBeInTheDocument();
  });
});

describe("generate invoices", () => {
  it("previews students × installments = invoices and the total from a dry run", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(url("/finance/invoices/generation"), async ({ request }) => {
        bodies.push(await request.json());
        return ok({
          dryRun: true,
          students: 12,
          studentsBilled: 11,
          invoices: 22,
          installmentsEach: 2,
          skipped: 0,
          total: 264000,
          throughDate: "2027-03-31",
          byPlan: [{ installmentPlanId: "plan-1", name: "Termly", invoices: 22 }]
        });
      })
    );
    renderScreen(<GenerationPreview body={{ feeStructureId: "fs-1", throughDate: "2027-03-31" }} />);
    expect(await screen.findByText(/^11 students × 2 installments = 22 invoices, ₹/)).toHaveTextContent(
      /2,64,000\.00$/
    );
    expect(screen.getByText(/1 student with nothing due/)).toBeInTheDocument();
    expect(bodies).toEqual([{ feeStructureId: "fs-1", throughDate: "2027-03-31", dryRun: true }]);
  });
});

function NewStructurePlans() {
  const draft = useStructureDraft(null);
  return (
    <>
      <StructureSidePanels structure={null} draft={draft} canEdit panelErrors={{}} setPanelErrors={() => {}} />
      <output>{`${draft.offered.join(",")}|${draft.defaultId}`}</output>
    </>
  );
}

describe("a new fee structure", () => {
  it("offers the year's only plan, as the default", async () => {
    server.use(
      http.get(url("/finance/installment-plans"), () => list([PLAN])),
      http.get(url("/finance/late-fee-rules"), () => list([]))
    );
    renderScreen(<NewStructurePlans />, {
      permissions: ["finance.installmentPlans.read", "finance.lateFeeRules.read"]
    });
    expect(await screen.findByText("plan-1|plan-1")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Termly" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Default" })).toBeChecked();
  });
});
