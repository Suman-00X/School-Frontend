import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const RoutesPage = lazy(() => import("./RoutesPage"));
export const RouteDetailPage = lazy(() => import("./RouteDetailPage"));
