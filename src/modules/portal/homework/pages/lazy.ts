import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const HomeworkListPage = lazy(() => import("./HomeworkListPage"));
export const HomeworkDetailPage = lazy(() => import("./HomeworkDetailPage"));
