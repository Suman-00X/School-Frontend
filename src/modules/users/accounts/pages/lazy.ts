import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const AccountsListPage = lazy(() => import("./AccountsListPage"));
export const AccountDetailPage = lazy(() => import("./AccountDetailPage"));
