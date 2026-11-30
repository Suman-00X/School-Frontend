import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const MyTicketPage = lazy(() => import("./MyTicketPage"));
export const MyTicketsPage = lazy(() => import("./MyTicketsPage"));
