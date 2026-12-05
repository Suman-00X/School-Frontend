import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { InstallmentPlan } from "../../installment-plans";

export type StructureItem = { id: string; feeHeadId: string; amount: number; feeHead: { id: string; name: string; code: string } };

export type OfferedPlan = Pick<InstallmentPlan, "id" | "name" | "academicYearId" | "installments"> & { isDefault: boolean };

/* What a class pays in a year (annual amounts per fee head), its plans and late-fee rule.
   classId null = every class. chargesLateFee true with no rule = the school's default rule. */
/* CLASS: annual amounts per fee head. TRANSPORT / HOSTEL (AUD-032): no items; each installment
   bills the months it covers at the student's stop (or fee slab) or room fee, under feeHeadId */
export type StructureKind = "CLASS" | "TRANSPORT" | "HOSTEL";

export type FeeStructure = {
  id: string;
  academicYearId: string;
  classId: string | null;
  kind?: StructureKind;
  feeHeadId?: string | null;
  feeHead?: { id: string; name: string; code: string } | null;
  name: string;
  description: string | null;
  chargesLateFee: boolean;
  lateFeeRuleId: string | null;
  items: StructureItem[];
  class: { id: string; className: string } | null;
  lateFeeRule: { id: string; name: string } | null;
  /* null for TRANSPORT / HOSTEL */
  totalAmount: number | null;
  defaultInstallmentPlanId: string | null;
  /* Default first */
  installmentPlans: OfferedPlan[];
  /* Invoices have been issued from it: its items are frozen and it can't be removed */
  inUse: boolean;
  createdAt: string;
  updatedAt: string;
};

export type StructureInput = {
  name: string;
  classId?: string;
  description?: string;
  kind?: StructureKind;
  feeHeadId?: string;
  items?: { feeHeadId: string; amount: number }[];
  installmentPlanIds: string[];
  defaultInstallmentPlanId: string;
  chargesLateFee: boolean;
  /* PATCH: null goes back to the school default */
  lateFeeRuleId?: string | null;
};

export const STRUCTURES_PATH = "/finance/fee-structures";

export const createStructure = (body: StructureInput) => api.post<FeeStructure>(STRUCTURES_PATH, body);
/* No classId on update */
export const updateStructure = ({ id, version, ...body }: Partial<Omit<StructureInput, "classId">> & { id: string; version?: string }) =>
  api.patch<FeeStructure>(`${STRUCTURES_PATH}/${id}`, body, { version });
export const removeStructure = (id: string) => api.delete<unknown>(`${STRUCTURES_PATH}/${id}`);

export const useStructure = (id: string | null) => useApiGet<FeeStructure>(id ? `${STRUCTURES_PATH}/${id}` : null);

/* "School default", the rule's name, or "None" */
export const lateFeeLabel = (s: Pick<FeeStructure, "chargesLateFee" | "lateFeeRule">) => (!s.chargesLateFee ? "None" : (s.lateFeeRule?.name ?? "School default"));
