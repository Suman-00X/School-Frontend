import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const ExportsPage = lazy(() => import("./ExportsPage"));
