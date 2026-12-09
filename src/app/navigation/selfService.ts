import { Backpack, House } from "lucide-react";
import type { NavModule } from "./types";

/* Home and the self-service module */
export const SELF_SERVICE_MODULES: NavModule[] = [
  { id: "home", label: "Home", icon: House, tabs: [{ label: "Dashboard", to: "/", end: true, match: ["/me"] }] },
  /* Self-service. Students and parents: "Student" is the selected child's pages (side list with
     the child switcher; /me/school opens the remembered child). Teachers: their sections and week.
     Every employee: their attendance, leave and payslips. Everyone: own library and the calendar. */
  {
    id: "portal",
    label: "My school",
    icon: Backpack,
    tabs: [
      { label: "Student", to: "/me/school", permissions: ["portal.learning.students"], match: ["/me/students"] },
      { label: "My sections", to: "/me/teaching/sections", permissions: ["portal.learning.teaching"] },
      { label: "My timetable", to: "/me/teaching/timetable", permissions: ["portal.learning.teaching"] },
      { label: "My attendance", to: "/hr/me/attendance", permissions: ["hr.staffAttendance.readOwn"] },
      { label: "My leave", to: "/hr/me/leave", permissions: ["hr.leaveRequests.readOwn", "hr.leaveBalances.readOwn"] },
      { label: "My payslips", to: "/hr/me/payslips", permissions: ["hr.payslips.readOwn"] },
      { label: "Library", to: "/library/my-loans", permissions: ["library.loans.readOwn", "library.holds.own"] },
      /* Employees who may be a hostel warden: the residents of the hostels they look after */
      { label: "Hostel residents", to: "/hostel/my-residents", permissions: ["hostel.myWardenship.read"] },
      { label: "Calendar", to: "/me/calendar", permissions: ["portal.learning.calendar"] },
      /* Everyone: the school's privacy notice, its grievance officer, my data and requests */
      { label: "My privacy", to: "/me/privacy", permissions: ["portal.privacy.read"] }
    ]
  }
];
