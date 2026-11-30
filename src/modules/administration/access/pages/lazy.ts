import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const OperatorRolesListPage = lazy(() => import("./OperatorRolesListPage"));
export const OperatorRoleEditorPage = lazy(() => import("./OperatorRoleEditorPage"));
export const OperatorRoleDetailPage = lazy(() => import("./OperatorRoleDetailPage"));
export const AssignmentsPage = lazy(() => import("./AssignmentsPage"));
export const HandoverWizardPage = lazy(() => import("./HandoverWizardPage"));
export const RolePoliciesPage = lazy(() => import("./RolePoliciesPage"));
