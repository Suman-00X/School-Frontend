import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const StaffListPage = lazy(() => import("./StaffListPage"));
export const NewStaffPage = lazy(() => import("./NewStaffPage"));
export const StaffDetailPage = lazy(() => import("./StaffDetailPage"));
