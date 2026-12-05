import type { RouteObject } from "react-router-dom";
import { routes as announcementRoutes } from "./announcements/routes";
import { routes as notificationRoutes } from "./notifications/routes";
import { routes as activityRoutes } from "./activity/routes";
import { routes as messagingRoutes } from "./messaging/routes";

/* Routes of the communication module: announcements (CO-01), send message (CO-02), the inbox
   (SH-06, at /me/notifications), messaging settings (AUD-033) and the module's activity log */
export const routes: RouteObject[] = [
  ...announcementRoutes,
  ...notificationRoutes,
  ...messagingRoutes,
  ...activityRoutes
];
