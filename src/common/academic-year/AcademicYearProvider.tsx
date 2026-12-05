import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, setAcademicYearHeader, type AcademicYear } from "@/common/api";
import { useAuth } from "@/common/auth";
import { AcademicYearContext, academicYearsQueryKey, type AcademicYearValue } from "./useAcademicYear";

/* The header's year switcher (employees only). Picking a year sends
   X-Academic-Year-Id on every request; the choice is kept per device. */

const STORAGE_KEY = "school.academicYearId";

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export function AcademicYearProvider({ children }: { children: ReactNode }) {
  const { status, can } = useAuth();
  const queryClient = useQueryClient();
  const canSwitch = status === "ready" && can("academics.academicYears.read");
  /* Signing out forgets the picked year: at the start (signed out) and when the status changes to
     signed out (adjusted while rendering, not in an effect); the stored copy is removed below */
  const [pickedId, setPickedId] = useState<string | null>(() => (status === "signedOut" ? null : readStored()));
  const [seenStatus, setSeenStatus] = useState(status);
  if (status !== seenStatus) {
    setSeenStatus(status);
    if (status === "signedOut") setPickedId(null);
  }

  const { data: years = [], isLoading } = useQuery({
    queryKey: academicYearsQueryKey,
    enabled: canSwitch,
    queryFn: async () =>
      (await api.get<AcademicYear[]>("/academics/academic-years", { limit: 100 }, { academicYearId: null })).data,
    staleTime: 5 * 60_000
  });

  const current = years.find(y => y.isCurrent) ?? null;
  const picked = years.find(y => y.id === pickedId) ?? null;
  const selected = picked ?? current;

  /* Only send the header when a non-current year is picked */
  const headerId = picked && !picked.isCurrent ? picked.id : null;
  setAcademicYearHeader(canSwitch ? headerId : null);

  useEffect(() => {
    if (status === "signedOut") {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [status]);

  const value = useMemo<AcademicYearValue>(
    () => ({
      years,
      current,
      selected,
      readOnly: !!selected?.archivedAt,
      canSwitch,
      isLoading,
      select: id => {
        setPickedId(id);
        try {
          if (id) localStorage.setItem(STORAGE_KEY, id);
          else localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        const next = years.find(y => y.id === id);
        setAcademicYearHeader(next && !next.isCurrent ? next.id : null);
        /* Year-scoped data must reload for the new year */
        void queryClient.invalidateQueries();
      }
    }),
    [years, current, selected, canSwitch, isLoading, queryClient]
  );

  return <AcademicYearContext.Provider value={value}>{children}</AcademicYearContext.Provider>;
}
