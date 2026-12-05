import { BedDouble, Bus, IdCard, LibraryBig, LifeBuoy, Megaphone, Package } from "lucide-react";
import type { NavModule } from "./types";

/* Messages, library, transport, hostel, HR, inventory and the helpdesk */
export const OPERATIONS_MODULES: NavModule[] = [
  {
    id: "communication",
    label: "Messages",
    icon: Megaphone,
    tabs: [
      { label: "Announcements", to: "/communication/announcements", permissions: ["communication.announcements.read"] },
      { label: "Send message", to: "/communication/messages/new", permissions: ["communication.notifications.send"] },
      /* AUD-033: senders, DLT and WhatsApp templates, fallback order, usage */
      { label: "Messaging", to: "/communication/messaging", permissions: ["communication.messaging.read"] },
      { label: "Activity", to: "/communication/activity", permissions: ["communication.activity.read"] }
    ]
  },
  {
    id: "library",
    label: "Library",
    icon: LibraryBig,
    tabs: [
      { label: "Desk", to: "/library/desk", permissions: ["library.loans.circulate"] },
      {
        label: "Loans & fines",
        to: "/library/loans",
        permissions: ["library.loans.read"],
        match: ["/library/borrowers"]
      },
      { label: "Holds", to: "/library/holds", permissions: ["library.holds.read"] },
      {
        label: "Catalogue",
        to: "/library/books",
        permissions: ["library.books.read", "library.books.browse"],
        match: ["/library/catalogue"],
        opens: [
          { to: "/library/books", permission: "library.books.read" },
          { to: "/library/catalogue", permission: "library.books.browse" }
        ]
      },
      { label: "Stock checks", to: "/library/stock-checks", permissions: ["library.stockChecks.read"] },
      { label: "Reports", to: "/library/reports", permissions: ["library.reports.read"] },
      {
        /* Policy, circulation rules, closures and the activity log, in a side list */
        label: "Setup",
        to: "/library/policy",
        permissions: [
          "library.policy.manage",
          "library.circulationRules.manage",
          "library.closures.manage",
          "library.books.read",
          "library.loans.read"
        ],
        match: ["/library/circulation-rules", "/library/closures", "/library/activity"]
      }
    ]
  },
  {
    id: "transport",
    label: "Transport",
    icon: Bus,
    tabs: [
      { label: "Vehicles", to: "/transport/vehicles", permissions: ["transport.vehicles.read"] },
      { label: "Routes", to: "/transport/routes", permissions: ["transport.routes.read"] },
      { label: "Fee slabs", to: "/transport/fee-slabs", permissions: ["transport.feeSlabs.read"] },
      { label: "Seat assignments", to: "/transport/assignments", permissions: ["transport.assignments.read"] },
      { label: "Rosters", to: "/transport/rosters", permissions: ["transport.roster.read"] },
      { label: "Activity", to: "/transport/activity", permissions: ["transport.activity.read"] }
    ]
  },
  {
    id: "hostel",
    label: "Hostel",
    icon: BedDouble,
    tabs: [
      { label: "Hostels", to: "/hostel/hostels", permissions: ["hostel.hostels.read"] },
      { label: "Bed allocations", to: "/hostel/allocations", permissions: ["hostel.allocations.read"] },
      { label: "Resources", to: "/hostel/resources", permissions: ["hostel.resources.read"] },
      {
        label: "Resource assignments",
        to: "/hostel/resource-assignments",
        permissions: ["hostel.resourceAssignments.read"]
      },
      { label: "Activity", to: "/hostel/activity", permissions: ["hostel.activity.read"] }
    ]
  },
  {
    id: "hr",
    label: "HR",
    icon: IdCard,
    tabs: [
      { label: "Attendance", to: "/hr/staff-attendance", permissions: ["hr.staffAttendance.read"] },
      {
        label: "Leave",
        to: "/hr/leave-requests",
        permissions: ["hr.leaveRequests.read", "hr.leaveBalances.read"]
      },
      { label: "Payroll", to: "/hr/payroll-runs", permissions: ["hr.payrollRuns.read"], match: ["/hr/payslips"] },
      {
        label: "Salaries",
        to: "/hr/employee-salaries",
        permissions: ["hr.employeeSalaries.read", "hr.salaryComponents.read"],
        match: ["/hr/salary-components", "/hr/salary"],
        opens: [
          { to: "/hr/employee-salaries", permission: "hr.employeeSalaries.read" },
          { to: "/hr/salary-components", permission: "hr.salaryComponents.read" }
        ]
      },
      { label: "Leave types", to: "/hr/leave-types", permissions: ["hr.leaveTypes.manage"] },
      { label: "Activity", to: "/hr/activity", permissions: ["hr.activity.read"] }
    ]
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: Package,
    tabs: [
      { label: "Items", to: "/inventory/items", permissions: ["inventory.items.read"] },
      { label: "Stock movements", to: "/inventory/movements", permissions: ["inventory.stock.read"] },
      { label: "Reports", to: "/inventory/reports", permissions: ["inventory.reports.read"] },
      { label: "Vendors", to: "/inventory/vendors", permissions: ["inventory.vendors.read"] },
      { label: "Categories", to: "/inventory/categories", permissions: ["inventory.categories.read"] },
      { label: "Activity", to: "/inventory/activity", permissions: ["inventory.activity.read"] }
    ]
  },
  /* Helpdesk (D-89): everyone's own tickets and the FAQs, the handlers' queue, the dashboard and categories */
  {
    id: "helpdesk",
    label: "Helpdesk",
    icon: LifeBuoy,
    tabs: [
      { label: "My tickets", to: "/helpdesk/my-tickets", permissions: ["helpdesk.tickets.raise"] },
      { label: "FAQs", to: "/helpdesk/faqs", permissions: ["helpdesk.tickets.raise"] },
      { label: "Queue", to: "/helpdesk/queue", permissions: ["helpdesk.tickets.handle"], match: ["/helpdesk/tickets"] },
      { label: "Dashboard", to: "/helpdesk/dashboard", permissions: ["helpdesk.reports.read"] },
      { label: "Categories", to: "/helpdesk/categories", permissions: ["helpdesk.categories.manage"] },
      { label: "Activity", to: "/helpdesk/activity", permissions: ["helpdesk.activity.read"] }
    ]
  }
];
