import { createContext, useContext } from "react";
import type { AcademicYear } from "@/common/api";

/* The header's year (see AcademicYearProvider) */

export type AcademicYearValue = {
  years: AcademicYear[];
  current: AcademicYear | null;
  /* The year the app is looking at (the picked one, else the current one) */
  selected: AcademicYear | null;
  /* An archived year is read-only: hide write buttons on year-scoped pages */
  readOnly: boolean;
  canSwitch: boolean;
  select: (id: string | null) => void;
  isLoading: boolean;
};

export const AcademicYearContext = createContext<AcademicYearValue | null>(null);

export const academicYearsQueryKey = ["academics", "academic-years", "all"] as const;

export function useAcademicYear() {
  const ctx = useContext(AcademicYearContext);
  if (!ctx) throw new Error("useAcademicYear must be used inside <AcademicYearProvider>");
  return ctx;
}
