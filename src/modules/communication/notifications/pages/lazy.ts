import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const InboxPage = lazy(() => import("./InboxPage"));
export const SendMessagePage = lazy(() => import("./SendMessagePage"));
