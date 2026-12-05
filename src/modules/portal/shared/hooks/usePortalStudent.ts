import { useOutletContext } from "react-router-dom";
import type { PortalStudent, PortalYear } from "../api/students";

export type PortalContext = {
  student: PortalStudent;
  students: PortalStudent[];
  /* The year the child's pages show: the picked one, else the current one (null: the child is
     not enrolled this year) */
  year: PortalYear | null;
  /* Sent as X-Academic-Year-Id for a picked year; undefined for the current one */
  academicYearId: string | undefined;
  /* Another year than the current one: nothing can be changed */
  readOnly: boolean;
};

/* The selected child, for pages inside the layout */
export const usePortalStudent = () => useOutletContext<PortalContext>();
