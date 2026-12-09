import { tabIndexOf } from "@/common/ui/focus";
import { formatDateTime } from "@/common/utils/format";
import type { RegisterInfo } from "../../api/attendance";

/* One register of the day: its label and whether it is taken, free or open */
export function RegisterChip({
  register: r,
  active,
  tabStop = active,
  onClick
}: {
  register: RegisterInfo;
  active: boolean;
  /* The chip Tab reaches in the list (the open one; the first when none is) */
  tabStop?: boolean;
  onClick: () => void;
}) {
  const state = r.free ? "Free" : r.taken ? (r.substitute ? "Substitute" : "Taken") : "Not taken";
  const cls = r.free ? "is-free" : r.taken ? (r.substitute ? "is-sub" : "is-taken") : "is-open";
  const label =
    r.kind === "PERIOD" ? r.label : { DAY: "Day", FORENOON: "Forenoon", AFTERNOON: "Afternoon", PERIOD: "" }[r.kind];
  const title = [
    r.label,
    r.teacher?.name,
    r.free ? `Free: ${r.free.reason}` : r.taken ? `Taken ${formatDateTime(r.takenAt)}` : "Not taken yet"
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      tabIndex={tabIndexOf(tabStop)}
      className={`reg-chip ${cls}${active ? " is-active" : ""}`}
      onClick={onClick}
      title={title}
    >
      <span className="reg-chip-label">{label}</span>
      <span className="reg-chip-state">{state}</span>
    </button>
  );
}
