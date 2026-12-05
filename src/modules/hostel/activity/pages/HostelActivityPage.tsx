import { ActivityLog } from "@/common/components/activity-log";
import { Page, PageIntro } from "@/common/ui";

/* MA-01 for Hostel: every change to hostels, rooms, beds and resources (owners only) */
export default function HostelActivityPage() {
  return (
    <Page>
      <PageIntro as="div">Who changed what in hostels, rooms, bed allocations and resources.</PageIntro>
      <ActivityLog basePath="/hostel/activity" module="hostel" />
    </Page>
  );
}
