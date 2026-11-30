import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const CoverPage = lazy(() => import("./CoverPage"));
export const MissingRegistersPage = lazy(() => import("./MissingRegistersPage"));
export const RegisterPage = lazy(() => import("./RegisterPage"));
