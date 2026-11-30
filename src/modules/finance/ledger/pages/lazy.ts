import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const AccountsPage = lazy(() => import("./AccountsPage"));
export const AccountLedgerPage = lazy(() => import("./AccountLedgerPage"));
export const JournalPage = lazy(() => import("./JournalPage"));
export const NewJournalEntryPage = lazy(() => import("./NewJournalEntryPage"));
export const TrialBalancePage = lazy(() => import("./TrialBalancePage"));
export const IncomeSummaryPage = lazy(() => import("./IncomeSummaryPage"));
