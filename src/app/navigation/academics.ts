import { GraduationCap } from "lucide-react";
import type { NavModule } from "./types";

export const ACADEMICS_MODULE: NavModule = {
  id: "academics",
  label: "Academics",
  icon: GraduationCap,
  tabs: [
    /* Setup: a side list of the year's setup pages: Curriculum first, then three groups: school structure,
       calendar (periods, timetables, school calendar) and policy (academics/shared/components/SetupLayout).
       The school calendar is in it but doesn't open the tab on its own: families read it in the portal. */
    {
      label: "Setup",
      to: "/academics/curriculum",
      permissions: [
        "academics.academicYears.read",
        "academics.classes.read",
        "academics.subjects.read",
        "academics.classSubjects.read",
        "academics.sectionSubjects.read",
        "academics.teacherAssignments.read",
        "academics.timetable.read",
        "academics.gradeScales.read",
        "academics.resultPolicies.read",
        "academics.assessmentSchemes.read"
      ],
      match: [
        "/academics/academic-years",
        "/academics/classes",
        "/academics/subjects",
        "/academics/periods",
        "/academics/timetable",
        "/academics/calendar",
        "/academics/grading",
        "/academics/attendance/policy",
        "/academics/exam-eligibility",
        "/academics/roll-numbers",
        "/academics/subject-codes",
        "/academics/nep-policy"
      ],
      opens: [
        { to: "/academics/curriculum", permission: "academics.sectionSubjects.read" },
        { to: "/academics/curriculum", permission: "academics.teacherAssignments.read" },
        { to: "/academics/academic-years", permission: "academics.academicYears.read" },
        { to: "/academics/classes", permission: "academics.classes.read" },
        { to: "/academics/subjects", permission: "academics.subjects.read" },
        { to: "/academics/timetable", permission: "academics.timetable.read" },
        { to: "/academics/grading", permission: "academics.gradeScales.read" }
      ]
    },
    { label: "Enrollments", to: "/academics/enrollments", permissions: ["academics.enrollments.read"] },
    /* Attendance: a side list (register, cover & substitute, missing registers); the policy is under Setup */
    {
      label: "Attendance",
      to: "/academics/attendance",
      permissions: ["academics.attendance.read", "academics.attendance.readMissingRegisters"],
      opens: [
        { to: "/academics/attendance", permission: "academics.attendance.read" },
        { to: "/academics/attendance/missing-registers", permission: "academics.attendance.readMissingRegisters" }
      ]
    },
    /* Exams & results: a side list (exams, marks entry, report cards); one exam's page drills in */
    {
      label: "Exams & results",
      to: "/academics/exams",
      permissions: [
        "academics.exams.read",
        "academics.marks.record",
        "academics.assessments.read",
        "academics.reportCards.read",
        "academics.assessmentSchemes.read"
      ],
      match: ["/academics/marks", "/academics/assessments", "/academics/results"],
      opens: [
        { to: "/academics/exams", permission: "academics.exams.read" },
        { to: "/academics/marks", permission: "academics.marks.record" },
        { to: "/academics/assessments", permission: "academics.assessments.read" },
        { to: "/academics/results", permission: "academics.reportCards.read" },
        { to: "/academics/results", permission: "academics.assessmentSchemes.read" }
      ]
    },
    { label: "Homework", to: "/academics/homework", permissions: ["academics.homework.read"] },
    { label: "Diary", to: "/academics/diary", permissions: ["academics.diary.read"] },
    { label: "Behaviour", to: "/academics/behaviour", permissions: ["academics.behaviourRemarks.read"] },
    /* Issued certificates and their formats (?tab=formats) */
    {
      label: "Certificates",
      to: "/academics/certificates",
      permissions: ["academics.certificates.read", "academics.certificateFormats.read"]
    },
    { label: "Activity", to: "/academics/activity", permissions: ["academics.activity.read"] }
  ]
};
