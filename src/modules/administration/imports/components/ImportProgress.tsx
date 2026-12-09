import { useMemo, useState } from "react";
import { Download, GraduationCap, Mail } from "lucide-react";
import { saveBlob } from "@/common/api";
import { useAuth } from "@/common/auth";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  DataTable,
  DescriptionList,
  Kpi,
  Pagination,
  Spinner,
  useConfirm,
  useToast
} from "@/common/ui";
import { toCsv } from "@/common/utils/csv";
import { formatDate, formatDateTime, formatMoney, plural } from "@/common/utils/format";
import { useSchoolCurrency } from "@/common/hooks";
import { useSendInvitations, type ImportType, type ImportView, type RowError } from "../api/imports";

/* Step "Importing" (QUEUED / PROCESSING): the page polls every 3 s */
export function ImportingStep({ job }: { job: ImportView }) {
  const pct = job.totalRows ? Math.round((job.processedRows / job.totalRows) * 100) : 0;
  return (
    <Card title={job.status === "QUEUED" ? "Waiting to start" : "Importing"}>
      <div className="stack">
        <div className="row-between">
          <span className="row">
            <Spinner /> {job.processedRows} of {plural(job.totalRows, "row")} processed
          </span>
          <strong>{pct}%</strong>
        </div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div style={{ width: `${pct}%` }} />
        </div>
        <div className="kpis">
          <Kpi label="Imported" value={job.succeeded} />
          <Kpi label="Already in, skipped" value={job.skipped ?? 0} />
          <Kpi label="Failed" value={job.failed} />
          <Kpi label="Rows in file" value={job.totalRows} />
        </div>
        <div className="small muted">You can leave this page; we will notify you when the import finishes.</div>
      </div>
    </Card>
  );
}

const PAGE = 50;

function downloadErrors(job: ImportView) {
  const rows = [["row", "message"], ...job.rowErrors.map(e => [e.row, e.message])];
  const base = job.fileName.replace(/\.csv$/i, "");
  saveBlob(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }), `${base}-errors.csv`);
}

/* What the imported rows became, by kind: [one, many, what happened] */
const DONE_NOUN: Record<ImportType, [string, string, string]> = {
  STUDENTS: ["student", "students", "admitted"],
  STAFF: ["account", "accounts", "created"],
  FEE_BALANCES: ["opening balance", "opening balances", "billed as previous dues"],
  PAST_PAYMENTS: ["past payment", "past payments", "recorded"],
  LIBRARY_BOOKS: ["copy", "copies", "added to the library"],
  INVENTORY_STOCK: ["item", "items", "added with opening stock"]
};
const doneText = (count: number, type: ImportType) => {
  const [one, many, what] = DONE_NOUN[type];
  return `${plural(count, one, many)} ${what}`;
};

/* Where to look at what was imported */
const OPEN_LINK: Record<ImportType, { to: string; label: string; permission: string }> = {
  STUDENTS: { to: "/users/students", label: "Open students", permission: "users.students.read" },
  STAFF: { to: "/users/staff", label: "Open staff", permission: "users.staff.read" },
  FEE_BALANCES: {
    to: "/finance/invoices?kind=OPENING_BALANCE",
    label: "Open invoices",
    permission: "finance.invoices.read"
  },
  PAST_PAYMENTS: { to: "/finance/invoices", label: "Open finance", permission: "finance.invoices.read" },
  LIBRARY_BOOKS: { to: "/library/books", label: "Open the library", permission: "library.books.read" },
  INVENTORY_STOCK: { to: "/inventory/items", label: "Open inventory", permission: "inventory.items.read" }
};

/* The import's summary as label/value pairs */
function summaryItems(job: ImportView, money: (n: number) => string) {
  const s = job.summary;
  if (!s) return [];
  const items: { label: string; value: string }[] = [];
  if (s.admissionNumbers)
    items.push(
      { label: "Highest kept admission number", value: s.admissionNumbers.highest },
      { label: "Next admission gets", value: s.admissionNumbers.next ?? "—" }
    );
  if (s.accountsByRole) {
    const byRole = Object.entries(s.accountsByRole).map(([role, n]) => `${n} ${role.toLowerCase().replace(/_/g, " ")}`);
    items.push({ label: "Accounts by role", value: byRole.join(", ") || "None" });
  }
  if (s.openingBalances)
    items.push(
      {
        label: "Previous dues billed",
        value: `${plural(s.openingBalances.invoices, "invoice")}, ${money(s.openingBalances.total)}`
      },
      { label: "Balances as of", value: formatDate(s.openingBalances.asOfDate) }
    );
  if (s.pastPayments)
    items.push({
      label: "Past payments",
      value: `${s.pastPayments.recorded}, ${money(s.pastPayments.total)} (for reference only)`
    });
  if (s.library)
    items.push({
      label: "Library",
      value: `${plural(s.library.books, "new title")}, ${plural(s.library.copies, "copy", "copies")}`
    });
  if (s.openingStock)
    items.push(
      { label: "Opening stock", value: `${plural(s.openingStock.items, "item")} worth ${money(s.openingStock.value)}` },
      { label: "Stock counted on", value: formatDate(s.openingStock.asOfDate) }
    );
  return items;
}

/* Staff imports create accounts without invitations: the school sends them when it is ready */
function InvitationsCard({ job }: { job: ImportView }) {
  const toast = useToast();
  const confirm = useConfirm();
  const send = useSendInvitations(job.id);
  const count = job.accountsCreated ?? 0;
  const go = async () => {
    const ok = await confirm({
      title: "Send invitations?",
      message: `${plural(count, "account")} from this import get an email to set their password. Accounts that already set one are skipped.`,
      confirmLabel: "Send invitations"
    });
    if (ok) send.mutate(undefined, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };
  return (
    <Card
      title="Invitations"
      subtitle={
        job.invitationsSentAt
          ? `Sent ${formatDateTime(job.invitationsSentAt)}. Send again to remind those who have not set a password.`
          : "The accounts were created without invitations. Send them when the school is ready."
      }
      actions={
        <Button
          icon={<Mail />}
          variant={job.invitationsSentAt ? undefined : "primary"}
          loading={send.isPending}
          onClick={() => void go()}
        >
          {job.invitationsSentAt ? "Send again" : "Send invitations"}
        </Button>
      }
    />
  );
}

/* Step "Done" (COMPLETED / FAILED) */
export function DoneStep({ job, canRun }: { job: ImportView; canRun: boolean }) {
  const { can } = useAuth();
  const currency = useSchoolCurrency();
  const items = summaryItems(job, n => formatMoney(n, currency));
  const open = OPEN_LINK[job.type];
  const [page, setPage] = useState(1);
  const errors = useMemo(() => job.rowErrors ?? [], [job.rowErrors]);
  const rows = useMemo<RowError[]>(() => errors.slice((page - 1) * PAGE, page * PAGE), [errors, page]);
  /* Only the first 1000 row errors are kept */
  const unlisted = job.failed - errors.length;

  return (
    <div className="stack">
      {job.status === "FAILED" ? (
        <Alert tone="danger" title="The import stopped">
          {job.failureReason ?? "The file could not be processed."} Rows imported before it stopped are kept.
        </Alert>
      ) : (
        <Alert tone={job.failed ? "warning" : "success"} title="Import finished">
          {doneText(job.succeeded, job.type)}
          {job.skipped ? `; ${plural(job.skipped, "row was", "rows were")} already in the school and skipped` : ""}
          {job.failed
            ? `; ${plural(job.failed, "row")} failed. Fix them in the file and import it again: rows already in are skipped.`
            : "."}
          {job.finishedAt && <span className="muted"> Finished {formatDateTime(job.finishedAt)}.</span>}
        </Alert>
      )}
      <div className="kpis">
        <Kpi label="Imported" value={job.succeeded} />
        <Kpi label="Already in, skipped" value={job.skipped ?? 0} />
        <Kpi label="Failed" value={job.failed} />
        <Kpi label="Rows in file" value={job.totalRows} />
      </div>
      {items.length > 0 && (
        <Card title="Summary">
          <DescriptionList items={items} />
        </Card>
      )}
      {job.type === "STAFF" && canRun && (job.accountsCreated ?? 0) > 0 && <InvitationsCard job={job} />}
      {errors.length > 0 && (
        <Card
          flush
          title="Rows with problems"
          subtitle={unlisted > 0 ? `The first ${errors.length} are listed` : undefined}
          actions={
            <Button size="sm" icon={<Download />} onClick={() => downloadErrors(job)}>
              Download as CSV
            </Button>
          }
        >
          <DataTable
            columns={[
              { key: "row", header: "Row", width: 80 },
              { key: "message", header: "Problem" }
            ]}
            rows={rows}
            rowKey={e => String(e.row)}
          />
          {errors.length > PAGE && (
            <Pagination
              meta={{ page, limit: PAGE, total: errors.length, totalPages: Math.ceil(errors.length / PAGE) }}
              onPageChange={setPage}
            />
          )}
        </Card>
      )}
      {can(open.permission) && job.succeeded > 0 && (
        <div className="form-actions">
          <ButtonLink to={open.to} variant="primary" icon={<GraduationCap />}>
            {open.label}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
