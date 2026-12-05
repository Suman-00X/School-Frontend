import { useSearchParams } from "react-router-dom";
import { Card, Stepper } from "@/common/ui";
import { PickSection } from "./PickSection";
import { SectionPeriods } from "./SectionPeriods";

/* Cover a period: section, then period, then the period's student list (each step in the URL) */
export function CoverSteps() {
  const [search, setSearch] = useSearchParams();
  const sectionId = search.get("sectionId") ?? "";
  const period = Number(search.get("period")) || 0;
  const go = (next: { sectionId?: string; period?: number }) =>
    setSearch(prev => {
      const q = new URLSearchParams(prev);
      if (next.sectionId) q.set("sectionId", next.sectionId);
      else q.delete("sectionId");
      if (next.period) q.set("period", String(next.period));
      else q.delete("period");
      return q;
    });

  const step = !sectionId ? 0 : !period ? 1 : 2;
  return (
    <div className="stack">
      <Card>
        <Stepper
          steps={["Section", "Period", "Students"]}
          current={step}
          onStepClick={i => go(i === 0 ? {} : { sectionId })}
        />
      </Card>
      {step === 0 && <PickSection onPick={(id, p) => go({ sectionId: id, period: p })} />}
      {step > 0 && (
        <SectionPeriods
          sectionId={sectionId}
          period={period}
          onPeriod={p => go({ sectionId, period: p })}
          onBack={() => go({})}
        />
      )}
    </div>
  );
}
