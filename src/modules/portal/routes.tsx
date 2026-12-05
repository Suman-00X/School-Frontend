import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { PortalLayout } from "./shared";
import { routes as sharedRoutes } from "./shared/routes";
import { childRoutes as learningChildren, routes as learningRoutes } from "./learning/routes";
import { childRoutes as homeworkChildren, routes as homeworkRoutes } from "./homework/routes";
import { childRoutes as behaviourChildren } from "./behaviour/routes";
import { childRoutes as diaryChildren } from "./diary/routes";
import { childRoutes as certificateChildren } from "./certificates/routes";
import { childRoutes as leaveChildren } from "./leave/routes";
import { childRoutes as helpdeskChildren } from "./helpdesk/routes";
import { childRoutes as feesChildren, routes as feesRoutes } from "./fees/routes";
import { childRoutes as transportHostelChildren } from "./transport-hostel/routes";
import { routes as libraryRoutes } from "./library/routes";
import { routes as hrRoutes } from "./hr/routes";
import { childRoutes as privacyChildren } from "@/modules/privacy/routes";

/* My school: a child's pages share the portal layout (child switcher + side list);
   records (a homework, an invoice) open full width; then everyone's self-service pages */
export const routes: RouteObject[] = [
  ...sharedRoutes,
  {
    path: "/me/students/:studentId",
    element: (
      <RequirePermission permission="portal.learning.students">
        <PortalLayout />
      </RequirePermission>
    ),
    children: [
      ...learningChildren,
      ...homeworkChildren,
      ...diaryChildren,
      ...behaviourChildren,
      ...certificateChildren,
      ...leaveChildren,
      ...helpdeskChildren,
      ...feesChildren,
      ...transportHostelChildren,
      ...privacyChildren
    ]
  },
  ...homeworkRoutes,
  ...feesRoutes,
  ...learningRoutes,
  ...libraryRoutes,
  ...hrRoutes
];
