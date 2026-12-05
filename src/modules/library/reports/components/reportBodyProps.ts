import type { ReactNode } from "react";
import type { ListMeta } from "@/common/api";

/* What every report's body gets from ReportBody */
export type ReportBodyProps = {
  data: unknown;
  money: (n: number | null | undefined) => string;
  /* Loading, the empty state and the paged reports' meta and onPageChange, for the tables */
  tableProps: { loading: boolean; empty: ReactNode; meta?: ListMeta; onPageChange?: (page: number) => void };
  empty: (title: string) => ReactNode;
};
