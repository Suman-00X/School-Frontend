import { useAuth } from "@/common/auth";
import { useListParams } from "@/common/hooks";
import { Card, Page, PageHeader, Select, Tabs } from "@/common/ui";
import { useMyLibraryAccounts } from "../api/library";
import { MyFinesTab } from "../components/MyFinesTab";
import { MyHoldsTab } from "../components/MyHoldsTab";
import { MyLoansTab } from "../components/MyLoansTab";
import "../../shared/portal.css";

const TABS = [
  { id: "loans", label: "Loans" },
  { id: "holds", label: "Reservations" },
  { id: "fines", label: "Fines" }
];

const LOAN_VIEWS = [
  { value: "out", label: "On loan" },
  { value: "overdue", label: "Overdue" },
  { value: "all", label: "History" }
];
const HOLD_VIEWS = [
  { value: "open", label: "Open" },
  { value: "all", label: "All" }
];

/* PO-07 · Library: your loans, reservations and fines (a parent: their children's, with a
   filter by child). Fines are paid at the library desk. */
export default function MyLibraryPage() {
  const { me, can } = useAuth();
  const accounts = useMyLibraryAccounts();
  const { params, setParams, setPage } = useListParams({ tab: "loans", loans: "out", holds: "open", who: "" });
  const tab = TABS.some(t => t.id === params.tab) ? params.tab : "loans";

  /* A parent's library is their children's: then rows are tagged and can be filtered by child */
  const others = (accounts.data ?? []).filter(a => a.borrower.id !== me?.account.id);
  const forFamily = others.length > 0;
  /* Borrowing paused (overdue items, fines over the limit): no new reservations either */
  const pausedWhy = (a: { canBorrow: boolean; blocks: { message: string }[] }) =>
    a.canBorrow ? null : a.blocks.map(b => b.message).join(". ");
  const kids = others.map(a => ({ id: a.borrower.id, name: a.borrower.name, paused: pausedWhy(a) }));
  const mine = (accounts.data ?? []).find(a => a.borrower.id === me?.account.id);
  const selfPaused = !forFamily && mine ? pausedWhy(mine) : null;
  const who = forFamily && kids.some(k => k.id === params.who) ? params.who : "";

  return (
    <Page>
      <PageHeader
        title="Library"
        subtitle={forFamily ? "Your children's loans, reservations and fines" : "Your loans, reservations and fines"}
      />
      <Card flush>
        <div className="row-between" style={{ padding: "0 14px", flexWrap: "wrap" }}>
          <Tabs tabs={TABS} value={tab} onChange={id => setParams({ tab: id })} />
        </div>
        {(tab !== "fines" || forFamily) && (
          <div className="filter-bar">
            {tab === "loans" && (
              <Select
                label="Show"
                className="select-sm"
                required
                value={params.loans}
                options={LOAN_VIEWS}
                onChange={e => setParams({ loans: e.target.value })}
              />
            )}
            {tab === "holds" && (
              <Select
                label="Show"
                className="select-sm"
                required
                value={params.holds}
                options={HOLD_VIEWS}
                onChange={e => setParams({ holds: e.target.value })}
              />
            )}
            {forFamily && (
              <Select
                label="Child"
                className="select-sm"
                value={who}
                placeholder="All children"
                options={kids.map(k => ({ value: k.id, label: k.name }))}
                onChange={e => setParams({ who: e.target.value })}
              />
            )}
          </div>
        )}
        {tab === "loans" && (
          <MyLoansTab
            view={params.loans}
            who={who}
            forFamily={forFamily}
            page={params.page}
            onPage={setPage}
            canRenew={can("library.loans.renewOwn")}
          />
        )}
        {tab === "holds" && (
          <MyHoldsTab
            view={params.holds}
            who={who}
            forFamily={forFamily}
            kids={kids}
            selfPaused={selfPaused}
            page={params.page}
            onPage={setPage}
            canReserve={can("library.holds.own")}
          />
        )}
        {tab === "fines" && (
          <MyFinesTab
            accounts={accounts.data}
            error={accounts.error}
            onRetry={() => void accounts.refetch()}
            who={who}
            forFamily={forFamily}
          />
        )}
      </Card>
    </Page>
  );
}
