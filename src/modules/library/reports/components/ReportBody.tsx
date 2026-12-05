import { EmptyState } from "@/common/ui";
import type { ListMeta } from "@/common/api";
import type { ReportId } from "../utils/reports";
import { AcquisitionsReport, InactiveBorrowersReport, MostBorrowedReport } from "./CollectionReports";
import { FinesCollectedReport, FinesOutstandingReport } from "./FineReports";
import { CurrentLoansReport, OverdueReport } from "./LoanReports";

export function ReportBody({
  id,
  data,
  loading,
  money,
  pager
}: {
  id: ReportId;
  data: never;
  loading: boolean;
  money: (n: number | null | undefined) => string;
  /* meta and onPageChange for the paged reports' tables */
  pager: { meta?: ListMeta; onPageChange?: (page: number) => void };
}) {
  const empty = (title: string) => <EmptyState title={title} />;
  const tableProps = { loading, empty: empty("Nothing in this report"), ...pager };
  const props = { data, money, tableProps, empty };

  switch (id) {
    case "current-loans":
      return <CurrentLoansReport {...props} />;
    case "overdue":
      return <OverdueReport {...props} />;
    case "fines-collected":
      return <FinesCollectedReport {...props} />;
    case "fines-outstanding":
      return <FinesOutstandingReport {...props} />;
    case "most-borrowed":
      return <MostBorrowedReport {...props} />;
    case "inactive-borrowers":
      return <InactiveBorrowersReport {...props} />;
    case "acquisitions":
      return <AcquisitionsReport {...props} />;
  }
}
