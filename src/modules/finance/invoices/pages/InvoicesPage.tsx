/* FI-07 · Invoices: the year's invoices with filters; generate invoices from a fee structure */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowRightLeft, FilePlus2, ReceiptText, SquarePlus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useListParams, useMoney } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState, Field, Page, PageIntro, Select, Switch, type Column } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { StudentSelect } from "@/modules/users";
import { Amount, InvoiceStatus, StudentCell } from "../../shared/components/FinanceStatus";
import { INVOICE_KIND_LABELS } from "../../shared/utils/statusLabels";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import { useInvoices, type Invoice, type InvoiceFilters } from "../api/invoices";
import { useStructureOptions } from "../api/pickers";
import { usePlanOptions } from "../../installment-plans";
import { CarryForwardDialog } from "../components/CarryForwardDialog";
import { ChargeStudentsDialog } from "../components/ChargeStudentsDialog";
import { GenerateInvoicesDialog } from "../components/GenerateInvoicesDialog";

const STATUS_OPTIONS = [
  { value: "ISSUED", label: "Issued", description: "Nothing paid yet" },
  { value: "PARTIALLY_PAID", label: "Part paid" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "CARRIED_FORWARD", label: "Carried forward", description: "Owed on a later year's previous-dues invoice" }
];

const KIND_OPTIONS = [
  { value: "STRUCTURE", label: "Fee installments", description: "Generated from fee structures" },
  { value: "AD_HOC", label: "Charges", description: "Charged to chosen students" },
  { value: "OPENING_BALANCE", label: "Opening balances", description: "Brought in from the old system" },
  { value: "ARREARS", label: "Previous dues", description: "Carried from an earlier year" }
];

export default function InvoicesPage() {
  const { can } = useAuth();
  const { readOnly, selected: year } = useAcademicYear();
  const money = useMoney();
  const { params, setParam, setParams, setPage } = useListParams({
    status: "",
    kind: "",
    feeStructureId: "",
    installmentPlanId: "",
    overdue: "",
    studentId: "",
    sort: ""
  });
  /* The filters' options are the API's values (an empty one is left out) */
  const list = useInvoices(params as InvoiceFilters);
  const structures = useStructureOptions();
  const plans = usePlanOptions();
  const [search, setSearch] = useSearchParams();
  /* ?generate=<feeStructureId> (from a fee structure's page) opens the wizard with it picked */
  const generateFor = search.get("generate");
  const [generating, setGenerating] = useState(false);
  const [charging, setCharging] = useState(false);
  const [carrying, setCarrying] = useState(false);

  const canIssue = can("finance.invoices.issue") && !readOnly;
  const closeWizard = () => {
    setGenerating(false);
    if (generateFor)
      setSearch(
        prev => {
          const next = new URLSearchParams(prev);
          next.delete("generate");
          return next;
        },
        { replace: true }
      );
  };
  const filtered = !!(
    params.status ||
    params.kind ||
    params.feeStructureId ||
    params.installmentPlanId ||
    params.overdue ||
    params.studentId
  );

  const columns: Column<Invoice>[] = [
    {
      key: "invoiceNumber",
      sortKey: "invoiceNumber",
      header: "Invoice no.",
      render: i => <span className="mono nowrap">{i.invoiceNumber}</span>
    },
    { key: "student", sortKey: "student", header: "Student", render: i => <StudentCell student={i.student} /> },
    {
      key: "structure",
      header: "Structure",
      render: i =>
        i.structure?.name ??
        (i.kind && i.kind !== "STRUCTURE" ? INVOICE_KIND_LABELS[i.kind] : <span className="muted">—</span>)
    },
    {
      key: "installment",
      header: "Installment",
      render: i =>
        i.installment ? `${i.installment.name}${i.plan ? ` · ${i.plan.name}` : ""}` : <span className="muted">—</span>
    },
    {
      key: "dueDate",
      sortKey: "dueDate",
      sortFirst: "desc",
      header: "Due",
      render: i => <span className="nowrap">{formatDate(i.dueDate)}</span>
    },
    {
      key: "total",
      sortKey: "total",
      sortFirst: "desc",
      header: "Total",
      align: "right",
      render: i => <Amount value={i.total} format={money} />
    },
    {
      key: "amountPaid",
      sortKey: "amountPaid",
      sortFirst: "desc",
      header: "Paid",
      align: "right",
      render: i => <Amount value={i.amountPaid} format={money} dashZero />
    },
    {
      key: "balance",
      sortKey: "balance",
      sortFirst: "desc",
      header: "Balance",
      align: "right",
      render: i => <Amount value={i.status === "CANCELLED" ? null : i.balance} format={money} dashZero />
    },
    {
      key: "status",
      sortKey: "status",
      header: "Status",
      render: i => <InvoiceStatus status={i.status} overdue={i.isOverdue} />
    }
  ];

  return (
    <Page>
      <PageIntro
        actions={
          canIssue && (
            <>
              <Button
                icon={<ArrowRightLeft />}
                onClick={() => setCarrying(true)}
                title="Year end: unpaid dues of one year into the next"
              >
                Carry dues forward
              </Button>
              <Button icon={<SquarePlus />} onClick={() => setCharging(true)}>
                Charge students
              </Button>
              <Button variant="primary" icon={<FilePlus2 />} onClick={() => setGenerating(true)}>
                Generate invoices
              </Button>
            </>
          )
        }
      >
        Fee invoices of {year?.yearName ?? "the selected year"}, newest due date first. Open one to see its lines,
        payments and late fee.
      </PageIntro>
      <Card flush>
        <div className="filter-bar">
          <StudentSelect
            label="Student"
            className="select-sm"
            value={params.studentId}
            onChange={e => setParam("studentId", e.target.value)}
            placeholder="Any student"
          />
          <Select
            label="Status"
            className="select-sm"
            value={params.status}
            onChange={e => setParam("status", e.target.value)}
            placeholder="Any status"
            options={STATUS_OPTIONS}
          />
          <Select
            label="Kind"
            className="select-sm"
            value={params.kind}
            onChange={e => setParam("kind", e.target.value)}
            placeholder="Any kind"
            options={KIND_OPTIONS}
          />
          {structures.allowed && (
            <Select
              label="Fee structure"
              className="select-sm"
              value={params.feeStructureId}
              onChange={e => setParam("feeStructureId", e.target.value)}
              placeholder="Any structure"
              options={structures.options}
            />
          )}
          {plans.allowed && (
            <Select
              label="Installment plan"
              className="select-sm"
              value={params.installmentPlanId}
              onChange={e => setParam("installmentPlanId", e.target.value)}
              placeholder="Any plan"
              options={plans.options}
            />
          )}
          <Field label="Show">
            <div style={{ height: 32, display: "flex", alignItems: "center" }}>
              <Switch
                label="Overdue only"
                checked={params.overdue === "true"}
                onChange={on => setParam("overdue", on ? "true" : "")}
              />
            </div>
          </Field>
        </div>
        <DataTable
          columns={columns}
          rows={list.rows}
          rowKey={i => i.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          sort={params.sort}
          onSortChange={s => setParam("sort", s)}
          rowHref={i => OPS_PATHS.invoice(i.id)}
          empty={
            filtered ? (
              <EmptyState
                icon={<ReceiptText />}
                title="No invoices match these filters."
                actions={
                  <Button
                    onClick={() =>
                      setParams({
                        status: "",
                        kind: "",
                        feeStructureId: "",
                        installmentPlanId: "",
                        overdue: "",
                        studentId: ""
                      })
                    }
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<ReceiptText />}
                title="No invoices this year yet"
                message="Invoices are generated from a fee structure, one per installment of each student's plan."
                actions={
                  canIssue && (
                    <Button variant="primary" icon={<FilePlus2 />} onClick={() => setGenerating(true)}>
                      Generate invoices
                    </Button>
                  )
                }
              />
            )
          }
        />
      </Card>
      {canIssue && (generating || !!generateFor) && (
        <GenerateInvoicesDialog structureId={generateFor ?? undefined} onClose={closeWizard} />
      )}
      {canIssue && charging && <ChargeStudentsDialog onClose={() => setCharging(false)} />}
      {canIssue && carrying && <CarryForwardDialog onClose={() => setCarrying(false)} />}
    </Page>
  );
}
