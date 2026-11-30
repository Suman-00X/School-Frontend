import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const EnrollmentsPage = lazy(() => import("./EnrollmentsPage"));
export const PromotionWizardPage = lazy(() => import("./PromotionWizardPage"));
