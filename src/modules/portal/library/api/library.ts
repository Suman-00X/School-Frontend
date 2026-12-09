import { useQuery } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { ApiData, Schemas } from "@/common/api/contract";

type Borrower = { id: string; firstName?: string; lastName?: string; role?: string; name: string };

/* GET /library/my-loans rows: the borrower's view, without the desk's notes and staff ids
   (types generated from the API's OpenAPI document; backend AR-CQF-1) */
export type Loan = Schemas["MyLibraryLoan"];

export type Hold = {
  id: string;
  bookId: string;
  borrowerUserId: string;
  status: "WAITING" | "READY" | "FULFILLED" | "CANCELLED" | "EXPIRED";
  requestedAt: string;
  notNeededAfter: string | null;
  readyOn: string | null;
  pickupBy: string | null;
  queuePosition: number | null;
  closedReason: string | null;
  book: { id: string; title: string; authors: string[]; itemType: string };
  copy: { id: string; accessionNumber: string } | null;
  borrower: Borrower;
};

/* GET /library/my-fines: one account for the caller, or one per child for a parent */
export type LibraryAccount = Schemas["MyLibraryAccount"];

export type CatalogueBook = {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  isbn: string | null;
  category: string | null;
  itemType: string;
  shelfLocation: string | null;
  availability: { total: number; available: number; onLoan: number; onHold: number; holdsWaiting: number };
  canBeBorrowed: boolean;
};

export const MY_LOANS_PATH = "/library/my-loans";
export const MY_HOLDS_PATH = "/library/my-holds";
export const MY_FINES_PATH = "/library/my-fines";
export const CATALOGUE_PATH = "/library/catalogue";

/* One account for the caller, or one per child for a parent: also how a parent's children
   are known here (the borrower ids that holds need) */
export function useMyLibraryAccounts() {
  const { can } = useAuth();
  return useQuery({
    queryKey: [MY_FINES_PATH],
    enabled: can("library.loans.readOwn"),
    queryFn: async ({ signal }) => (await api.get<LibraryAccount[]>(MY_FINES_PATH, undefined, { signal })).data
  });
}

export const placeHold = (body: { bookId: string; notNeededAfter?: string; borrowerUserId?: string }) =>
  api.post<Hold>(MY_HOLDS_PATH, body);
export const cancelHold = (holdId: string) => api.post<Hold>(`${MY_HOLDS_PATH}/${segment(holdId)}/cancellation`, {});
/* Same rules as the desk, and refused while the borrower is blocked (overdue items, fines) */
export const renewLoan = (loanId: string) =>
  api.post<ApiData<"/library/my-loans/{loanId}/renewal", "post">>(`${MY_LOANS_PATH}/${segment(loanId)}/renewal`, {});

export const HOLD_STATUS_LABELS: Record<Hold["status"], string> = {
  WAITING: "Waiting",
  READY: "Ready to collect",
  FULFILLED: "Collected",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired"
};
export const HOLD_STATUS_TONES = {
  WAITING: "info",
  READY: "success",
  FULFILLED: "neutral",
  CANCELLED: "neutral",
  EXPIRED: "neutral"
} as const;
export const LOAN_STATUS_LABELS: Record<Loan["status"], string> = {
  ISSUED: "On loan",
  RETURNED: "Returned",
  LOST: "Lost"
};
