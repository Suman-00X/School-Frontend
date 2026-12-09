import { Link } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { Card, Skeleton } from "@/common/ui";
import { todayIso } from "@/common/utils/format";
import { useHomeCounts, type HomeCountKey } from "../api/counts";

/* Today's figures for the people who run a module (librarian, HR, store, accounts, helpdesk):
   the totals of the module's own lists, all from one read (GET /me/home-counts, AUD-155), each
   opening the list to act on. Only the ones the person may read. */
type Figure = {
  key: HomeCountKey;
  label: string;
  to: string;
  permission: string;
};

const figures = (today: string): Figure[] => [
  {
    key: "overdueInvoices",
    label: "Overdue invoices",
    to: "/finance/invoices?overdue=true",
    permission: "finance.invoices.read"
  },
  {
    key: "paymentsToday",
    label: "Payments today",
    to: `/finance/payments?from=${today}&to=${today}`,
    permission: "finance.payments.read"
  },
  {
    key: "overdueLoans",
    label: "Library loans overdue",
    to: "/library/loans?overdue=true",
    permission: "library.loans.read"
  },
  {
    key: "pendingLeave",
    label: "Staff leave to decide",
    to: "/hr/leave-requests?status=PENDING",
    permission: "hr.leaveRequests.decide"
  },
  {
    key: "lowStock",
    label: "Items at reorder level",
    to: "/inventory/items?lowStock=true",
    permission: "inventory.items.read"
  },
  {
    key: "unassignedTickets",
    label: "Unassigned tickets",
    to: "/helpdesk/queue?view=UNASSIGNED",
    permission: "helpdesk.tickets.handle"
  }
];

export function WorkFigures() {
  const { can } = useAuth();
  const mayRead = (f: Figure) => can(f.permission);
  const counts = useHomeCounts(figures(todayIso()).some(mayRead));
  /* "Payments today" opens the school's today, once the counts bring it */
  const shown = figures(counts.data?.today ?? todayIso()).filter(mayRead);
  if (!shown.length) return null;
  return (
    <Card title="Today">
      <div className="work-figures">
        {shown.map(f => (
          <Link key={f.key} to={f.to} className="work-figure">
            <span className="work-figure-value">
              {counts.isLoading ? (
                <Skeleton width={40} height={24} />
              ) : counts.error ? (
                "—"
              ) : (
                (counts.data?.counts[f.key] ?? "—")
              )}
            </span>
            <span className="work-figure-label">{f.label}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
