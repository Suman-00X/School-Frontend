import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const StudentsListPage = lazy(() => import("./StudentsListPage"));
export const AdmissionWizardPage = lazy(() => import("./AdmissionWizardPage"));
export const StudentProfilePage = lazy(() => import("./StudentProfilePage"));
