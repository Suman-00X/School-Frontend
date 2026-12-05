import type { CopyStatus, FineMethod, ItemType } from "../../shared/api/types";

/* What each report returns */

export type LoanRow = {
  loanId: string;
  title: string;
  accessionNumber: string;
  borrower: string;
  role: string;
  className: string;
  issuedOn: string;
  dueDate: string;
  daysOverdue: number;
  renewals: number;
  lateFine: number;
  fineOutstanding: number;
};
export type CurrentLoans = { asOf: string; count: number; overdue: number; loans: LoanRow[] };
export type Overdue = { asOf: string; count: number; finesAccrued: number; loans: LoanRow[] };
export type FinesCollected = {
  from: string;
  to: string;
  collected: number;
  byMethod: Partial<Record<FineMethod, number>>;
  waived: number;
  waivers: number;
  payments: {
    id: string;
    paidOn: string;
    receiptNumber: string;
    borrowerUserId: string;
    borrower: string;
    className: string;
    title: string;
    accessionNumber: string;
    method: FineMethod;
    amount: number;
  }[];
};
export type FinesOutstanding = {
  asOf: string;
  total: number;
  borrowers: {
    borrowerUserId: string;
    borrower: string;
    role: string;
    className: string;
    loans: number;
    outstanding: number;
  }[];
};
export type MostBorrowed = {
  from: string;
  to: string;
  titles: {
    bookId: string;
    title: string;
    authors: string;
    category: string | null;
    loans: number;
    borrowers: number;
  }[];
};
export type Inactive = {
  since: string;
  count: number;
  borrowers: {
    userId: string;
    name: string;
    role: string;
    className: string;
    lastIssuedOn: string | null;
    loansEver: number;
  }[];
};
export type Acquisitions = {
  from: string;
  to: string;
  count: number;
  totalValue: number;
  copies: {
    id: string;
    acquiredOn: string;
    accessionNumber: string;
    title: string;
    authors: string;
    itemType: ItemType;
    source: string | null;
    price: number | null;
    status: CopyStatus;
  }[];
};
