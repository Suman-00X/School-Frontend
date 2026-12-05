import { Suspense } from "react";
import { createBrowserRouter, Outlet, type RouteObject } from "react-router-dom";
import { PublicOnly, RequireAuth, RequireModule } from "@/common/auth";
import { RootRouteError, RouteError } from "@/common/errors";
import { AppShell } from "./shell/AppShell";
import { NotFound, Page, PageLoader } from "@/common/ui";
import {
  linkRoutes as authLinkRoutes,
  publicRoutes as authPublicRoutes,
  routes as authRoutes
} from "@/modules/auth/routes";
import { routes as homeRoutes } from "@/modules/home/routes";
import { importListRoutes, routes as administrationRoutes } from "@/modules/administration/routes";
import { listRoutes as userListRoutes, routes as userRoutes, UserManagementLayout } from "@/modules/users/routes";
import { routes as academicsRoutes } from "@/modules/academics/routes";
import { routes as portalRoutes } from "@/modules/portal/routes";
import { routes as financeRoutes } from "@/modules/finance/routes";
import { routes as communicationRoutes } from "@/modules/communication/routes";
import { routes as libraryRoutes } from "@/modules/library/routes";
import { routes as transportRoutes } from "@/modules/transport/routes";
import { routes as hostelRoutes } from "@/modules/hostel/routes";
import { routes as hrRoutes } from "@/modules/hr/routes";
import { routes as inventoryRoutes } from "@/modules/inventory/routes";
import { routes as reportsRoutes } from "@/modules/reports/routes";
import { routes as filesRoutes } from "@/modules/files/routes";
import { routes as helpdeskRoutes } from "@/modules/helpdesk/routes";
import { routes as privacyRoutes } from "@/modules/privacy/routes";
import { routes as platformRoutes } from "@/modules/platform/routes";

/* An add-on module's pages exist only when the module is switched on for the school */
const addOn = (module: string, children: RouteObject[]): RouteObject => ({
  element: <RequireModule module={module} />,
  children
});

/* Errors thrown while rendering: under the shell only the content area shows <RouteError> (the
   rail and header stay); anything above it (sign-in pages, the shell itself) gets <RootRouteError> */
export const router = createBrowserRouter([
  {
    /* Pages load their code on first visit; outside the shell this shows while one loads */
    element: (
      <Suspense fallback={<PageLoader full />}>
        <Outlet />
      </Suspense>
    ),
    errorElement: <RootRouteError />,
    children: [
      {
        element: (
          <PublicOnly>
            <Outlet />
          </PublicOnly>
        ),
        children: authPublicRoutes
      },
      ...authLinkRoutes,
      /* The admin console (system admins): its own sign-in and frame */
      ...platformRoutes,
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              {
                errorElement: <RouteError />,
                children: [
                  ...homeRoutes,
                  ...authRoutes,
                  /* Admin › User Management: the user lists and imports share one side list */
                  { element: <UserManagementLayout />, children: [...userListRoutes, ...importListRoutes] },
                  ...userRoutes,
                  ...academicsRoutes,
                  ...portalRoutes,
                  addOn("finance", financeRoutes),
                  addOn("communication", communicationRoutes),
                  addOn("library", libraryRoutes),
                  addOn("transport", transportRoutes),
                  addOn("hostel", hostelRoutes),
                  addOn("hr", hrRoutes),
                  addOn("inventory", inventoryRoutes),
                  addOn("reports", reportsRoutes),
                  addOn("files", filesRoutes),
                  addOn("helpdesk", helpdeskRoutes),
                  ...privacyRoutes,
                  ...administrationRoutes,
                  {
                    path: "*",
                    element: (
                      <Page>
                        <NotFound message="This page does not exist." />
                      </Page>
                    )
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
]);
