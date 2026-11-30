import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const DeskPage = lazy(() => import("./DeskPage"));
export const LoansPage = lazy(() => import("./LoansPage"));
export const BorrowerPage = lazy(() => import("./BorrowerPage"));
