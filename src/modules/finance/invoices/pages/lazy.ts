import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const InvoicesPage = lazy(() => import("./InvoicesPage"));
export const InvoiceDetailPage = lazy(() => import("./InvoiceDetailPage"));
