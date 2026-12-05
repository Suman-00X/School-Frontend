import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { PrivacyLayout } from "./components/PrivacyLayout";
import {
  ChildPrivacyPage,
  ConsentOverviewPage,
  ErasuresPage,
  MyPrivacyPage,
  PrivacyNoticePage,
  PrivacySettingsPage
} from "./pages/lazy";

/* Privacy (AUD-016, AUD-034, AUD-122): Admin › Privacy for the school, My privacy for everyone,
   and each child's Privacy page in the portal (childRoutes, inside the portal layout) */
export const routes: RouteObject[] = [
  {
    element: <PrivacyLayout />,
    children: [
      {
        path: "/privacy/settings",
        element: (
          <RequirePermission permission="privacy.settings.read">
            <PrivacySettingsPage />
          </RequirePermission>
        )
      },
      {
        path: "/privacy/notice",
        element: (
          <RequirePermission permission="privacy.notices.read">
            <PrivacyNoticePage />
          </RequirePermission>
        )
      },
      {
        path: "/privacy/consents",
        element: (
          <RequirePermission permission="privacy.consents.read">
            <ConsentOverviewPage />
          </RequirePermission>
        )
      },
      {
        path: "/privacy/erasures",
        element: (
          <RequirePermission permission="privacy.erasures.read">
            <ErasuresPage />
          </RequirePermission>
        )
      }
    ]
  },
  {
    path: "/me/privacy",
    element: (
      <RequirePermission permission="portal.privacy.read">
        <MyPrivacyPage />
      </RequirePermission>
    )
  }
];

export const childRoutes: RouteObject[] = [
  {
    path: "privacy",
    element: (
      <RequirePermission permission="portal.privacy.readConsents">
        <ChildPrivacyPage />
      </RequirePermission>
    )
  }
];
