/* AC-09 · Attendance register: one section's day. Register chips (Day / Forenoon / Afternoon /
   Period n, as the school's mode takes them), one register's student list to take or retake,
   or the whole day read-only. Summary tab: totals per student over a date range. */
import { Link } from "react-router-dom";
import { PageIntro, Tabs, useTabParam, type TabItem } from "@/common/ui";
import { SETUP_PATHS } from "../../shared/utils/paths";
import { MODE_TEXT, useAttendancePolicy } from "../api/attendance";
import { RegisterTab } from "../components/register/RegisterTab";
import { SummaryTab } from "../components/register/SummaryTab";

export default function RegisterPage() {
  const policy = useAttendancePolicy();
  const tabs: TabItem[] = [
    { id: "register", label: "Register" },
    { id: "summary", label: "Summary" }
  ];
  const [tab, setTab] = useTabParam(tabs);
  const p = policy.data;
  const lockText = p
    ? p.editWindowDays === 0
      ? "the same day"
      : `${p.editWindowDays} day${p.editWindowDays === 1 ? "" : "s"} after their date`
    : "";

  return (
    <div className="stack">
      <PageIntro
        actions={
          <Link to={SETUP_PATHS.attendancePolicy} className="btn btn-sm btn-ghost">
            Attendance policy
          </Link>
        }
      >
        {p
          ? `The school takes attendance ${MODE_TEXT[p.mode]}. Registers lock ${lockText}.`
          : "Take and review a section's registers."}
      </PageIntro>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "register" ? <RegisterTab /> : <SummaryTab />}
    </div>
  );
}
