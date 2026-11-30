import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const CounterPage = lazy(() => import("./CounterPage"));
export const PaymentsPage = lazy(() => import("./PaymentsPage"));
export const RefundsPage = lazy(() => import("./RefundsPage"));
