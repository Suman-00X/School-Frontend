import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const MyAttendancePage = lazy(() => import("./MyAttendancePage"));
export const MyLeavePage = lazy(() => import("./MyLeavePage"));
export const MyPayslipsPage = lazy(() => import("./MyPayslipsPage"));
