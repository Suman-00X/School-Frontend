import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const BooksPage = lazy(() => import("./BooksPage"));
export const BookDetailPage = lazy(() => import("./BookDetailPage"));
export const CataloguePage = lazy(() => import("./CataloguePage"));
export const CatalogueEntryPage = lazy(() => import("./CatalogueEntryPage"));
