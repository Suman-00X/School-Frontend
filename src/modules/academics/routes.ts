import type { RouteObject } from "react-router-dom";
import { routes as academicYearRoutes } from "./academic-years";
import { routes as classRoutes } from "./classes";
import { routes as subjectRoutes } from "./subjects";
import { routes as curriculumRoutes } from "./class-subjects";
import { routes as teacherAssignmentRoutes } from "./teacher-assignments";
import { routes as calendarRoutes } from "./calendar";
import { routes as attendancePolicyRoutes } from "./attendance-policy";
import { routes as examEligibilityRoutes } from "./exam-eligibility";
import { routes as subjectCodeRoutes } from "./subject-codes";
import { routes as gradingRoutes } from "./grading";
import { routes as nepPolicyRoutes } from "./nep-policy";
import { routes as enrollmentRoutes } from "./enrollments";
import { setupArea } from "./shared/components/SetupLayout";
import { routes as timetableRoutes } from "./timetable";
import { routes as attendanceRoutes } from "./attendance";
import { routes as homeworkRoutes } from "./homework";
import { routes as behaviourRoutes } from "./behaviour";
import { routes as diaryRoutes } from "./diary";
import { routes as certificateRoutes } from "./certificates";
import { areaRoutes as examAreaRoutes, routes as examRoutes, resultsArea } from "./exams";
import { areaRoutes as marksAreaRoutes } from "./marks";
import { areaRoutes as resultsAreaRoutes } from "./report-cards";
import { areaRoutes as assessmentAreaRoutes, routes as assessmentRoutes } from "./assessments";
import { routes as activityRoutes } from "./activity";

/* Setup pages share the Setup side list (setupArea); the other areas are header tabs of their own */
export const routes: RouteObject[] = [setupArea([...academicYearRoutes, ...classRoutes, ...subjectRoutes, ...curriculumRoutes, ...teacherAssignmentRoutes, ...timetableRoutes, ...calendarRoutes, ...gradingRoutes, ...attendancePolicyRoutes, ...examEligibilityRoutes, ...subjectCodeRoutes, ...nepPolicyRoutes]), ...enrollmentRoutes, ...attendanceRoutes, ...homeworkRoutes, ...diaryRoutes, ...behaviourRoutes, ...certificateRoutes, resultsArea([...examAreaRoutes, ...marksAreaRoutes, ...assessmentAreaRoutes, ...resultsAreaRoutes]), ...examRoutes, ...assessmentRoutes, ...activityRoutes];
