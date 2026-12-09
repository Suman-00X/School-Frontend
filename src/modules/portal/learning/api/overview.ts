import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/common/api";
import type { Schemas } from "@/common/api/contract";
import { useAuth } from "@/common/auth";
import { MY_STUDENTS_PATH, type PortalStudent } from "../../shared/api/students";
import { ATTENDANCE_ALERTS_PATH, type AttendanceAlerts } from "./learning";

/* GET /me/overview (O2): the family home in one read: the children (as /me/students), their
   low-attendance alerts (as /me/attendance-alerts) and one summary per child. Current year. */
export type FamilyOverview = Schemas["FamilyOverview"];
export type FamilySummary = Schemas["FamilyOverviewSummary"];
export const FAMILY_OVERVIEW_PATH = "/me/overview";

/* Shared by the warning box and the child cards (one request). The children and the alerts it
   brings are put in their own caches too, so the child pages do not ask for them again. */
export function useFamilyOverview() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: [FAMILY_OVERVIEW_PATH],
    enabled: can("portal.learning.students"),
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      const data = (await api.get<FamilyOverview>(FAMILY_OVERVIEW_PATH, undefined, { signal, academicYearId: null }))
        .data;
      queryClient.setQueryData<PortalStudent[]>([MY_STUDENTS_PATH], data.students as PortalStudent[]);
      queryClient.setQueryData<AttendanceAlerts>([ATTENDANCE_ALERTS_PATH], data.attendanceAlerts as AttendanceAlerts);
      return data;
    }
  });
}
