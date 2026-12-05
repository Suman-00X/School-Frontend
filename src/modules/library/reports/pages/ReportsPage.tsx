/* LB-08 · Library reports: seven reports in a side list, each with its parameters, tiles, table and exports */
import { Navigate, useParams } from "react-router-dom";
import { SideNavLayout } from "@/common/layout/SideNav";
import { Page } from "@/common/ui";
import { Report } from "../components/Report";
import { REPORTS } from "../utils/reports";

export default function ReportsPage() {
  const { report = "" } = useParams();
  const meta = REPORTS.find(r => r.id === report);
  if (!meta) return <Navigate to="/library/reports/current-loans" replace />;
  return (
    <Page>
      <SideNavLayout groups={[{ items: REPORTS.map(r => ({ label: r.label, to: `/library/reports/${r.id}` })) }]}>
        {/* key: each report keeps its own parameters */}
        <Report key={meta.id} id={meta.id} about={meta.about} />
      </SideNavLayout>
    </Page>
  );
}
