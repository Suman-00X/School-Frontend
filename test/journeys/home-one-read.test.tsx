/* O2 and AUD-155: the home page reads its cards in one request each. The family cards and the
   attendance warning come from GET /me/overview (no read per child); the Get started card and
   the Today figures from GET /me/home-counts (no list asked for one row to read its total).
   MSW fails any other request, so these tests also prove no other call is made. */
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AttendanceWarning, FamilyHome } from "@/modules/portal";
import { GetStartedCard } from "@/modules/home/components/GetStartedCard";
import { WorkFigures } from "@/modules/home/components/WorkFigures";
import { http, ok, server, url } from "../setup/server";
import { person, renderScreen } from "../setup/render";

const CHILD = {
  id: "s1",
  userId: "u-s1",
  studentCode: "STU-1",
  admissionNumber: "ADM-101",
  firstName: "Tara",
  lastName: "Iyer",
  current: {
    academicYearId: "year-2026",
    sectionId: "sec-8b",
    section: "Class 8-B",
    rollNumber: "8B-01",
    status: "ACTIVE"
  },
  years: []
};

const OVERVIEW = {
  today: "2026-12-09",
  students: [CHILD],
  attendanceAlerts: {
    asOf: "2026-12-09",
    threshold: 75,
    minDays: 10,
    students: [
      {
        studentId: "s1",
        firstName: "Tara",
        lastName: "Iyer",
        section: "Class 8-B",
        percentage: 70,
        basis: "DAYS",
        attendedDays: 70,
        countedDays: 100,
        toRecover: { unit: "DAYS", count: 20 }
      }
    ]
  },
  summaries: [
    {
      studentId: "s1",
      attendance: { today: "ABSENT", month: { present: 5, absent: 2 }, percentage: 70 },
      fees: { currency: "INR", balance: 4400, overdue: 1200, invoices: 2, payable: true, onlinePayments: true },
      homework: { pending: 2, next: { id: "hw1", title: "Fractions sheet", dueDate: "2026-12-11" } },
      diary: { toSign: 1, latest: "2026-12-08" }
    }
  ]
};

describe("family home (O2)", () => {
  it("shows the warning and each child's card from one overview read", async () => {
    let reads = 0;
    server.use(
      http.get(url("/me/overview"), () => {
        reads++;
        return ok(OVERVIEW);
      })
    );
    renderScreen(
      <>
        <AttendanceWarning />
        <FamilyHome />
      </>,
      {
        as: person("PARENT"),
        permissions: [
          "portal.learning.students",
          "portal.fees.read",
          "portal.fees.pay",
          "portal.homework.read",
          "portal.diary.read",
          "portal.diary.sign"
        ]
      }
    );

    expect(await screen.findByText("Tara's attendance is below 75%")).toBeInTheDocument();
    expect(screen.getByText("Tara Iyer")).toBeInTheDocument();
    expect(screen.getByText(/This month: 5 present, 2 absent · 70% this year/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Pay ₹4,400/ })).toBeInTheDocument();
    expect(screen.getByText(/2 to do/)).toBeInTheDocument();
    expect(screen.getByText("1 day to sign")).toBeInTheDocument();
    expect(reads).toBe(1);
  });

  it("leaves out a line the summary has no part for", async () => {
    server.use(
      http.get(url("/me/overview"), () =>
        ok({
          ...OVERVIEW,
          attendanceAlerts: { ...OVERVIEW.attendanceAlerts, students: [] },
          summaries: [{ ...OVERVIEW.summaries[0], fees: null, diary: null }]
        })
      )
    );
    renderScreen(<FamilyHome />, {
      as: person("PARENT"),
      permissions: ["portal.learning.students", "portal.homework.read"]
    });
    expect(await screen.findByText(/2 to do/)).toBeInTheDocument();
    expect(screen.queryByText("Fees")).not.toBeInTheDocument();
    expect(screen.queryByText("Diary")).not.toBeInTheDocument();
  });
});

describe("home counts (AUD-155)", () => {
  it("fills the Get started card and the Today figures from one counts read", async () => {
    let reads = 0;
    server.use(
      http.get(url("/me/home-counts"), () => {
        reads++;
        /* overdueLoans is missing: the person may not read that list */
        return ok({
          academicYearId: "year-2026",
          today: "2026-12-09",
          counts: { classes: 12, sections: 50, students: 1500, overdueInvoices: 7, paymentsToday: 3 }
        });
      })
    );
    renderScreen(
      <>
        <GetStartedCard />
        <WorkFigures />
      </>,
      {
        as: person("ADMIN"),
        permissions: [
          "academics.academicYears.read",
          "academics.classes.read",
          "academics.classes.create",
          "academics.sections.read",
          "users.students.read",
          "users.students.admit",
          "finance.invoices.read",
          "finance.payments.read",
          "library.loans.read"
        ]
      }
    );

    expect(await screen.findByText("12 classes, 50 sections in 2026-27")).toBeInTheDocument();
    expect(screen.getByText("1500 students")).toBeInTheDocument();
    const overdue = screen.getByRole("link", { name: /Overdue invoices/ });
    expect(overdue).toHaveTextContent("7");
    expect(screen.getByRole("link", { name: /Payments today/ })).toHaveAttribute(
      "href",
      "/finance/payments?from=2026-12-09&to=2026-12-09"
    );
    expect(screen.getByRole("link", { name: /Library loans overdue/ })).toHaveTextContent("—");
    await waitFor(() => expect(reads).toBe(1));
  });
});
