import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const PayrollRunDetailPage = lazy(() => import("./PayrollRunDetailPage"));
export const PayrollRunsPage = lazy(() => import("./PayrollRunsPage"));
export const PayslipPage = lazy(() => import("./PayslipPage"));
export const SalaryRedirect = lazy(() => import("./SalaryRedirect"));
export const SalarySetupPage = lazy(() => import("./SalarySetupPage"));
