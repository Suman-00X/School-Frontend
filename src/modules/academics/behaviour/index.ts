/* academics/behaviour: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* The log book, for the student profile (PE-02) and the portal (PO-12) */
export { StudentBehaviourTab } from "./components/StudentBehaviourTab";
export { BehaviourLog, BehaviourKpis, NoRemarks } from "./components/BehaviourLog";
export { MonthlyKindsChart, MonthlyPointsChart } from "./components/BehaviourCharts";
export type { BehaviourRemark, BehaviourSummary, BehaviourTrends } from "./api/behaviour";
