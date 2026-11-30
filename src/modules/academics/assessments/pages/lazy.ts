import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const AssessmentMarksPage = lazy(() => import("./AssessmentMarksPage"));
export const AssessmentsPage = lazy(() => import("./AssessmentsPage"));
