import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const ExamsPage = lazy(() => import("./ExamsPage"));
export const ExamDetailPage = lazy(() => import("./ExamDetailPage"));
