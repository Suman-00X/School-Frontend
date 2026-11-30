import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const ImportsListPage = lazy(() => import("./ImportsListPage"));
export const ImportDetailPage = lazy(() => import("./ImportDetailPage"));
