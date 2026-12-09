import { api, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { BehaviourRemark, BehaviourSummary, BehaviourTrends } from "@/modules/academics";
import { studentPath } from "../../shared/api/students";

/* GET /me/students/:studentId/behaviour-remarks (the year picked in the portal, sent as
   X-Academic-Year-Id), its summary and monthly trends, and the parent's acknowledgement
   (POST …/:remarkId/acknowledgement). Staff-only entries and notes never reach the portal. */
export const behaviourPath = (studentId: string) => `${studentPath(studentId)}/behaviour-remarks`;

export const useMyBehaviourSummary = (studentId: string, academicYearId?: string) =>
  useApiGet<BehaviourSummary>(`${behaviourPath(studentId)}/summary`, undefined, { academicYearId });

export const useMyBehaviourTrends = (studentId: string, academicYearId?: string) =>
  useApiGet<BehaviourTrends>(`${behaviourPath(studentId)}/trends`, undefined, { academicYearId });

export const acknowledgeRemark = ({ studentId, remarkId }: { studentId: string; remarkId: string }) =>
  api.post<BehaviourRemark>(`${behaviourPath(studentId)}/${segment(remarkId)}/acknowledgement`);
