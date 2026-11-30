import { lazy } from "react";

/* This area's pages, each loaded on its first visit (its own chunk) */
export const PrivacySettingsPage = lazy(() => import("./PrivacySettingsPage"));
export const PrivacyNoticePage = lazy(() => import("./PrivacyNoticePage"));
export const ConsentOverviewPage = lazy(() => import("./ConsentOverviewPage"));
export const ErasuresPage = lazy(() => import("./ErasuresPage"));
export const MyPrivacyPage = lazy(() => import("./MyPrivacyPage"));
export const ChildPrivacyPage = lazy(() => import("./ChildPrivacyPage"));
