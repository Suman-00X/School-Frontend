/* AC-10 · Cover and substitute: on a period-wise day, section → period → student list, to take
   an absent teacher's period, or mark it free when nobody of the section can. Free periods tab:
   every free period, with Remove. */
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { Tabs, useTabParam, type TabItem } from "@/common/ui";
import { PageIntro } from "../../shared/components/PageIntro";
import { CoverSteps } from "../components/cover/CoverSteps";
import { FreePeriods } from "../components/cover/FreePeriods";

export default function CoverPage() {
  const { can } = useAuth();
  const [, setSearch] = useSearchParams();
  const tabs: TabItem[] = [
    { id: "cover", label: "Cover a period", hidden: !can("academics.attendance.record") },
    { id: "free", label: "Free periods", hidden: !can("academics.attendance.read") }
  ];
  const [tab] = useTabParam(tabs);
  const switchTab = (id: string) => setSearch(id === tabs.find(t => !t.hidden)?.id ? {} : { tab: id }, { replace: true });
  return (
    <div className="stack">
      <PageIntro>
        {tab === "cover"
          ? "Take the register of a period whose teacher is away, or mark it free when nobody of the section can cover it."
          : "Periods marked free: no register was due, and they count in nobody's attendance."}
      </PageIntro>
      <Tabs tabs={tabs} value={tab} onChange={switchTab} />
      {tab === "cover" ? <CoverSteps /> : <FreePeriods />}
    </div>
  );
}
