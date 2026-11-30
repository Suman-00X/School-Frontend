import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const OverviewPage = lazy(() => import("./OverviewPage"));
export const TimetablePage = lazy(() => import("./TimetablePage"));
export const AttendancePage = lazy(() => import("./AttendancePage"));
export const ResultsPage = lazy(() => import("./ResultsPage"));
export const AdmitCardsPage = lazy(() => import("./AdmitCardsPage"));
export const CalendarPage = lazy(() => import("./CalendarPage"));
export const TeachingSectionsPage = lazy(() => import("./TeachingSectionsPage"));
export const TeachingTimetablePage = lazy(() => import("./TeachingTimetablePage"));
