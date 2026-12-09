import { api, segment } from "@/common/api";
import { useApiGet, useApiMutation } from "@/common/hooks";
import type { ApiBody, ApiData, ApiQuery } from "@/common/api/contract";
import type { BorrowerAccount, Loan, LoanDetail, LoanRecovery } from "../../shared/api/types";

export const LOANS_PATH = "/library/loans";

/* Circulation changes loans, accounts, copies, holds, the catalogue and the reports */
export const CIRCULATION_INVALIDATES = [
  LOANS_PATH,
  "/library/borrowers",
  "/library/copies",
  "/library/books",
  "/library/catalogue",
  "/library/holds",
  "/library/reports"
];

export type IssueInput = ApiBody<"/library/loans", "post">;
export type LoanFilters = ApiQuery<"/library/loans">;
export type ReturnInput = { id: string } & ApiBody<"/library/loans/{loanId}/return", "post">;
export type PayInput = { id: string } & ApiBody<"/library/loans/{loanId}/fine-payment", "post">;
export type WaiveInput = { id: string } & ApiBody<"/library/loans/{loanId}/fine-waiver", "post">;
/* The payment or waiver, with the loan as it now stands */
export type FinePaymentResult = ApiData<"/library/loans/{loanId}/fine-payment", "post">;
export type FineWaiverResult = ApiData<"/library/loans/{loanId}/fine-waiver", "post">;

export const useLoan = (loanId: string | null) =>
  useApiGet<LoanDetail>(loanId ? `${LOANS_PATH}/${segment(loanId)}` : null);

export const useAccount = (userId: string | null, enabled = true) =>
  useApiGet<BorrowerAccount>(userId ? `/library/borrowers/${segment(userId)}/account` : null, undefined, { enabled });

const opts = { invalidate: CIRCULATION_INVALIDATES };

export const useIssue = () => useApiMutation((body: IssueInput) => api.post<LoanDetail>(LOANS_PATH, body), opts);

export const useReturn = () =>
  useApiMutation(
    ({ id, ...body }: ReturnInput) => api.post<LoanDetail>(`${LOANS_PATH}/${segment(id)}/return`, body),
    opts
  );

export const useRenew = () =>
  useApiMutation((id: string) => api.post<LoanDetail>(`${LOANS_PATH}/${segment(id)}/renewal`), opts);

export const useRecordFound = () =>
  useApiMutation(
    ({ id, notes }: { id: string; notes?: string }) =>
      api.post<LoanRecovery>(`${LOANS_PATH}/${segment(id)}/recovery`, notes ? { notes } : {}),
    opts
  );

export const usePayFine = () =>
  useApiMutation(
    ({ id, ...body }: PayInput) => api.post<FinePaymentResult>(`${LOANS_PATH}/${segment(id)}/fine-payment`, body),
    opts
  );

export const useWaiveFine = () =>
  useApiMutation(
    ({ id, ...body }: WaiveInput) => api.post<FineWaiverResult>(`${LOANS_PATH}/${segment(id)}/fine-waiver`, body),
    opts
  );

/* The open loan of a copy (return mode) */
export async function findOpenLoan(copyId: string): Promise<Loan | null> {
  const filters: LoanFilters = { copyId, status: "ISSUED", limit: 1 };
  const res = await api.get<Loan[]>(LOANS_PATH, filters);
  return res.data[0] ?? null;
}
