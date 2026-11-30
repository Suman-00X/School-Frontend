import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const TeachersListPage = lazy(() => import("./TeachersListPage"));
export const NewTeacherPage = lazy(() => import("./NewTeacherPage"));
export const TeacherDetailPage = lazy(() => import("./TeacherDetailPage"));
