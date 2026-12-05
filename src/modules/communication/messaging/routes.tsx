import { Navigate, type RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { MessagingLayout } from "./components/MessagingLayout";
import { MessagingPage } from "./pages/lazy";

const READ = "communication.messaging.read";

/* Communication › Messaging (AUD-033): sender, templates, fallback order, usage */
export const routes: RouteObject[] = [
  { path: "/communication/messaging", element: <Navigate to="/communication/messaging/sender" replace /> },
  {
    element: <MessagingLayout />,
    children: (["sender", "templates", "fallback", "usage"] as const).map(section => ({
      path: `/communication/messaging/${section}`,
      element: (
        <RequirePermission permission={READ}>
          <MessagingPage section={section} />
        </RequirePermission>
      )
    }))
  }
];
