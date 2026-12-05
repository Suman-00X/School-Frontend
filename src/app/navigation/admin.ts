import { ChartColumn, FolderOpen, ShieldCheck } from "lucide-react";
import type { NavModule } from "./types";

/* Reports, files and the school administration */
export const ADMIN_MODULES: NavModule[] = [
  {
    id: "reports",
    label: "Reports",
    icon: ChartColumn,
    tabs: [
      {
        label: "Dashboards",
        to: "/reports/dashboards",
        permissions: [
          "reports.dashboards.overview",
          "reports.dashboards.attendance",
          "reports.dashboards.fees",
          "reports.dashboards.academics"
        ],
        opens: [
          { to: "/reports/dashboards/overview", permission: "reports.dashboards.overview" },
          { to: "/reports/dashboards/attendance", permission: "reports.dashboards.attendance" },
          { to: "/reports/dashboards/fees", permission: "reports.dashboards.fees" },
          { to: "/reports/dashboards/academics", permission: "reports.dashboards.academics" }
        ]
      },
      {
        label: "Exports",
        to: "/reports/exports",
        permissions: [
          "reports.exports.students",
          "reports.exports.attendance",
          "reports.exports.fees",
          "reports.exports.results"
        ]
      }
    ]
  },
  {
    id: "files",
    label: "Files",
    icon: FolderOpen,
    tabs: [
      { label: "Documents", to: "/files", permissions: ["files.documents.read"] },
      { label: "Activity", to: "/files/activity", permissions: ["files.activity.read"] }
    ]
  },
  {
    id: "administration",
    label: "Admin",
    icon: ShieldCheck,
    tabs: [
      {
        label: "User Management",
        to: "/users",
        permissions: [
          "users.accounts.read",
          "users.students.read",
          "users.parents.read",
          "users.teachers.read",
          "users.staff.read",
          "administration.imports.read"
        ],
        match: ["/administration/imports"],
        opens: [
          { to: "/users", permission: "users.accounts.read" },
          { to: "/users/students", permission: "users.students.read" },
          { to: "/users/parents", permission: "users.parents.read" },
          { to: "/users/teachers", permission: "users.teachers.read" },
          { to: "/users/staff", permission: "users.staff.read" },
          { to: "/administration/imports", permission: "administration.imports.read" }
        ]
      },
      { label: "School settings", to: "/administration/settings", permissions: ["administration.settings.read"] },
      { label: "Access control", to: "/administration/access", permissions: ["administration.access.read"] },
      { label: "Audit log", to: "/administration/audit-logs", permissions: ["administration.auditLogs.read"] },
      {
        label: "Privacy",
        to: "/privacy/settings",
        permissions: [
          "privacy.settings.read",
          "privacy.notices.read",
          "privacy.consents.read",
          "privacy.erasures.read"
        ],
        match: ["/privacy"],
        opens: [
          { to: "/privacy/settings", permission: "privacy.settings.read" },
          { to: "/privacy/notice", permission: "privacy.notices.read" },
          { to: "/privacy/consents", permission: "privacy.consents.read" },
          { to: "/privacy/erasures", permission: "privacy.erasures.read" }
        ]
      }
    ]
  }
];
