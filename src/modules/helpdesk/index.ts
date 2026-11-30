import type { RouteObject } from "react-router-dom";
import { routes as activityRoutes } from "./activity";
import { routes as categoryRoutes } from "./categories";
import { routes as dashboardRoutes } from "./dashboard";
import { routes as faqRoutes } from "./faqs";
import { routes as myTicketRoutes } from "./my-tickets";
import { routes as queueRoutes } from "./queue";

/* Helpdesk (D-89, common HR case-management tools): queries, requests, complaints, grievances and
   suggestions. My tickets (HD-01/02), the handlers' queue and ticket page (HD-03/04), the
   dashboard (HD-05), categories (HD-06), the activity log (HD-07) and the FAQs (HD-08). The
   portal's PO-16 reuses the raiser's pieces exported below. */
export const routes: RouteObject[] = [...myTicketRoutes, ...queueRoutes, ...dashboardRoutes, ...categoryRoutes, ...activityRoutes, ...faqRoutes];

export { PORTAL_BASE, raiserApi } from "./shared/api/helpdesk";
export type { RaiserApi, RaiserTicket } from "./shared/api/helpdesk";
export { MyTicketsList } from "./shared/components/MyTicketsList";
export { RaiseTicketDrawer } from "./shared/components/RaiseTicketDrawer";
export { FaqBrowser } from "./shared/components/FaqViews";
export { RaiserTicketView } from "./shared/components/RaiserTicketView";
