import type { RouteObject } from "react-router-dom";
import { routes as academicYearRoutes } from "./academic-years/routes";
import { routes as classRoutes } from "./classes/routes";
import { routes as subjectRoutes } from "./subjects/routes";
import { routes as curriculumRoutes } from "./class-subjects/routes";
import { routes as teacherAssignmentRoutes } from "./teacher-assignments/routes";
import { routes as calendarRoutes } from "./calendar/routes";
import { routes as attendancePolicyRoutes } from "./attendance-policy/routes";
import { routes as examEligibilityRoutes } from "./exam-eligibility/routes";
import { routes as subjectCodeRoutes } from "./subject-codes/routes";
import { routes as gradingRoutes } from "./grading/routes";
import { routes as nepPolicyRoutes } from "./nep-policy/routes";
import { routes as enrollmentRoutes } from "./enrollments/routes";
import { setupArea } from "./shared/utils/setupArea";
import { routes as timetableRoutes } from "./timetable/routes";
import { routes as attendanceRoutes } from "./attendance/routes";
import { routes as homeworkRoutes } from "./homework/routes";
import { routes as behaviourRoutes } from "./behaviour/routes";
import { routes as diaryRoutes } from "./diary/routes";
import { routes as certificateRoutes } from "./certificates/routes";
import { areaRoutes as examAreaRoutes, routes as examRoutes, resultsArea } from "./exams/routes";
import { areaRoutes as marksAreaRoutes } from "./marks/routes";
import { areaRoutes as resultsAreaRoutes } from "./report-cards/routes";
import { areaRoutes as assessmentAreaRoutes, routes as assessmentRoutes } from "./assessments/routes";
import { routes as activityRoutes } from "./activity/routes";

/* Setup pages share the Setup side list (setupArea); the other areas are header tabs of their own */
export const routes: RouteObject[] = [
  setupArea([
    ...academicYearRoutes,
    ...classRoutes,
    ...subjectRoutes,
    ...curriculumRoutes,
    ...teacherAssignmentRoutes,
    ...timetableRoutes,
    ...calendarRoutes,
    ...gradingRoutes,
    ...attendancePolicyRoutes,
    ...examEligibilityRoutes,
    ...subjectCodeRoutes,
    ...nepPolicyRoutes
  ]),
  ...enrollmentRoutes,
  ...attendanceRoutes,
  ...homeworkRoutes,
  ...diaryRoutes,
  ...behaviourRoutes,
  ...certificateRoutes,
  resultsArea([...examAreaRoutes, ...marksAreaRoutes, ...assessmentAreaRoutes, ...resultsAreaRoutes]),
  ...examRoutes,
  ...assessmentRoutes,
  ...activityRoutes
];
