import { Outlet } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { SideNavLayout } from "@/common/layout/SideNav";
import { Page } from "@/common/ui";

/* Admin › Privacy: the school's privacy work in one side list (AUD-016, AUD-034, AUD-122) */
export function PrivacyLayout() {
  const { can } = useAuth();
  const groups = [
    {
      items: [
        { label: "Settings and retention", to: "/privacy/settings", hidden: !can("privacy.settings.read") },
        { label: "Privacy notice", to: "/privacy/notice", hidden: !can("privacy.notices.read") },
        { label: "Consents", to: "/privacy/consents", hidden: !can("privacy.consents.read") },
        { label: "Erasures", to: "/privacy/erasures", hidden: !can("privacy.erasures.read") }
      ]
    }
  ];
  return (
    <Page>
      <SideNavLayout groups={groups}>
        <Outlet />
      </SideNavLayout>
    </Page>
  );
}
