import { Outlet } from "react-router-dom";
import { SideNavLayout } from "@/common/layout/SideNav";
import { Page } from "@/common/ui";

/* Communication › Messaging (AUD-033): who sends, the registered templates, the fallback order
   and the month's usage, in one side list */
export function MessagingLayout() {
  return (
    <Page>
      <SideNavLayout
        groups={[
          {
            items: [
              { label: "Sender", to: "/communication/messaging/sender" },
              { label: "Templates", to: "/communication/messaging/templates" },
              { label: "Fallback order", to: "/communication/messaging/fallback" },
              { label: "Usage", to: "/communication/messaging/usage" }
            ]
          }
        ]}
      >
        <Outlet />
      </SideNavLayout>
    </Page>
  );
}
