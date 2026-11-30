import { Suspense } from "react";
import { createBrowserRouter, Outlet } from "react-router-dom";
import { PublicOnly, RequireAuth } from "@/common/auth";
import { RootRouteError, RouteError } from "@/common/errors";
import { AppShell } from "@/common/layout/AppShell";
import { NotFound, Page, PageLoader } from "@/common/ui";
import { linkRoutes as authLinkRoutes, publicRoutes as authPublicRoutes, routes as authRoutes } from "@/modules/auth";
import { routes as homeRoutes } from "@/modules/home";
import { importListRoutes, routes as administrationRoutes } from "@/modules/administration";
import { listRoutes as userListRoutes, routes as userRoutes, UserManagementLayout } from "@/modules/users";
import { routes as academicsRoutes } from "@/modules/academics";
import { routes as portalRoutes } from "@/modules/portal";
import { routes as financeRoutes } from "@/modules/finance";
import { routes as communicationRoutes } from "@/modules/communication";
import { routes as libraryRoutes } from "@/modules/library";
import { routes as transportRoutes } from "@/modules/transport";
import { routes as hostelRoutes } from "@/modules/hostel";
import { routes as hrRoutes } from "@/modules/hr";
import { routes as inventoryRoutes } from "@/modules/inventory";
import { routes as reportsRoutes } from "@/modules/reports";
import { routes as filesRoutes } from "@/modules/files";
import { routes as helpdeskRoutes } from "@/modules/helpdesk";
import { routes as privacyRoutes } from "@/modules/privacy";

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
                  ...financeRoutes,
                  ...communicationRoutes,
                  ...libraryRoutes,
                  ...transportRoutes,
                  ...hostelRoutes,
                  ...hrRoutes,
                  ...inventoryRoutes,
                  ...reportsRoutes,
                  ...filesRoutes,
                  ...helpdeskRoutes,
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
