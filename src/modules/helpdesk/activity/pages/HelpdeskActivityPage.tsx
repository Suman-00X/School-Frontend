/* HD-07 · Helpdesk activity (MA-01): every change made in the helpdesk. An anonymous raiser's
   own actions are never written here (D-89), so the log can't name them. */
import { ActivityLog } from "@/common/components/activity-log";
import { Page } from "@/common/ui";
import { PageIntro } from "../../shared/components/PageIntro";

export default function HelpdeskActivityPage() {
  return (
    <Page>
      <PageIntro>Who changed what in the helpdesk, newest first. Anonymous raisers' own actions are not logged.</PageIntro>
      <ActivityLog basePath="/helpdesk/activity" module="helpdesk" />
    </Page>
  );
}
