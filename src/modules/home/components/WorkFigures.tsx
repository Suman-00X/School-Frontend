import { Link } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { useApiList } from "@/common/hooks";
import { Card, Skeleton } from "@/common/ui";
import { todayIso } from "@/common/utils/format";

/* Today's figures for the people who run a module (librarian, HR, store, accounts, helpdesk):
   counts from the module's own lists (one row asked for, the total read), each opening the list
   to act on. Only the ones the person may read. */
type Figure = {
  key: string;
  label: string;
  path: string;
  query: Record<string, string | number | boolean>;
  to: string;
  permission: string;
};

const figures = (today: string): Figure[] => [
  {
    key: "overdueInvoices",
    label: "Overdue invoices",
    path: "/finance/invoices",
    query: { overdue: "true" },
    to: "/finance/invoices?overdue=true",
    permission: "finance.invoices.read"
  },
  {
    key: "paymentsToday",
    label: "Payments today",
    path: "/finance/payments",
    query: { from: today, to: today },
    to: `/finance/payments?from=${today}&to=${today}`,
    permission: "finance.payments.read"
  },
  {
    key: "overdueLoans",
    label: "Library loans overdue",
    path: "/library/loans",
    query: { overdue: true },
    to: "/library/loans?overdue=true",
    permission: "library.loans.read"
  },
  {
    key: "pendingLeave",
    label: "Staff leave to decide",
    path: "/hr/leave-requests",
    query: { status: "PENDING" },
    to: "/hr/leave-requests?status=PENDING",
    permission: "hr.leaveRequests.decide"
  },
  {
    key: "lowStock",
    label: "Items at reorder level",
    path: "/inventory/items",
    query: { lowStock: true },
    to: "/inventory/items?lowStock=true",
    permission: "inventory.items.read"
  },
  {
    key: "unassignedTickets",
    label: "Unassigned tickets",
    path: "/helpdesk/tickets",
    query: { view: "UNASSIGNED" },
    to: "/helpdesk/queue?view=UNASSIGNED",
    permission: "helpdesk.tickets.handle"
  }
];

export function WorkFigures() {
  const { can } = useAuth();
  const shown = figures(todayIso()).filter(f => can(f.permission));
  if (!shown.length) return null;
  return (
    <Card title="Today">
      <div className="work-figures">
        {shown.map(f => (
          <WorkFigure key={f.key} figure={f} />
        ))}
      </div>
    </Card>
  );
}

function WorkFigure({ figure }: { figure: Figure }) {
  const list = useApiList<unknown>(figure.path, { ...figure.query, limit: 1 });
  return (
    <Link to={figure.to} className="work-figure">
      <span className="work-figure-value">
        {list.isLoading ? <Skeleton width={40} height={24} /> : list.error ? "—" : (list.meta?.total ?? 0)}
      </span>
      <span className="work-figure-label">{figure.label}</span>
    </Link>
  );
}
