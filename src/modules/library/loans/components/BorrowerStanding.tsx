import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useMoney } from "@/common/hooks";
import type { BorrowerAccount } from "../../shared/api/types";
import { StatChips } from "../../shared/components/LibraryBits";
import { ITEM_TYPE_LABELS, LOANABLE_ITEM_TYPES } from "../../shared/utils/labels";
import { issueRefusal } from "../utils/issueRefusal";

/* KPI chips of a borrower's account (On loan, Overdue, Fines, Credit) */
export function AccountChips({ account }: { account: BorrowerAccount | undefined }) {
  const money = useMoney();
  const a = account;
  return (
    <StatChips
      items={[
        { label: "On loan", value: a ? a.openLoans : "–" },
        { label: "Overdue", value: a ? a.overdueLoans : "–", tone: a?.overdueLoans ? "danger" : undefined },
        {
          label: "Fines",
          value: a ? money(a.finesOutstanding) : "–",
          tone: a?.finesOutstanding ? "warning" : undefined
        },
        { label: "Credit", value: a ? money(a.credit) : "–", tone: a?.credit ? "success" : undefined }
      ]}
    />
  );
}

/* Whether the borrower may borrow now: refusals and blocks in red, else one quiet line */
export function StandingBox({ account }: { account: BorrowerAccount | undefined }) {
  if (!account) return <div className="lib-standing" />;
  const inactive = account.borrower.status !== "ACTIVE";
  const refusals = account.refusals;
  const refusesAll = !inactive && refusals.length >= LOANABLE_ITEM_TYPES.length;
  /* Several types refused for one reason (the overall limit) read as one line */
  const lines = [...new Set(refusals.map(r => r.message))];

  if (inactive || refusesAll || !account.canBorrow)
    return (
      <div className="lib-standing is-blocked" role="alert">
        <div className="row" style={{ gap: 8, fontWeight: 600 }}>
          <ShieldAlert size={16} /> Can't borrow right now
        </div>
        <ul>
          {inactive ? (
            <li>{issueRefusal(account, null)}</li>
          ) : (
            <>
              {(refusesAll ? lines : []).map(m => (
                <li key={m}>{m}</li>
              ))}
              {account.blocks.map(b => (
                <li key={b.reason}>{b.message}</li>
              ))}
            </>
          )}
        </ul>
        {!inactive && !refusesAll && <div className="small">Issue anyway with an override reason under Options.</div>}
      </div>
    );
  return (
    <div className="lib-standing">
      <div className="row" style={{ gap: 8 }}>
        <ShieldCheck size={16} className="text-success" />
        {refusals.length
          ? `Can borrow, except ${refusals.map(r => ITEM_TYPE_LABELS[r.itemType].toLowerCase()).join(" and ")}`
          : "Can borrow"}
      </div>
      {lines.length > 0 && (
        <ul className="small muted">
          {lines.map(m => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
