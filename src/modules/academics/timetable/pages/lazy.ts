import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const PeriodsPage = lazy(() => import("./PeriodsPage"));
export const TimetablePage = lazy(() => import("./TimetablePage"));
