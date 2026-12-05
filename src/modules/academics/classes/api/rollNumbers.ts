import { api } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* Roll numbers (AC-12): the school's rule for ordering them, and renumbering sections by it.
   Numbers keep their format (6A-001); only the order follows the rule. */

export type RollNumberOrder = RollNumberPolicy["rollNumberOrder"];

export const ROLL_NUMBER_ORDERS: { value: RollNumberOrder; label: string; hint: string }[] = [
  { value: "ALPHABETICAL", label: "Alphabetical", hint: "By first, middle and last name" },
  {
    value: "RESULT_RANK",
    label: "By last year's result",
    hint: "Best final result of last year first, then the rest A–Z"
  }
];

export const orderLabel = (o: RollNumberOrder | undefined) => ROLL_NUMBER_ORDERS.find(r => r.value === o)?.label ?? "";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* ageToleranceYears: the admission age rule (AUD-059): a class takes students of its usual age
   (Class 1: 6 when the year starts) give or take this many years; null: no age rule */
export type RollNumberPolicy = Schemas["EnrollmentPolicy"];

/* AUD-031: YEARLY: ADM<yy>-<serial>, counted per year; CONTINUOUS: one series across years,
   prefix + serial padded to width (what an import that kept old numbers switches to).
   next: what the next admission gets (CONTINUOUS only) */
export type AdmissionNumberRule = RollNumberPolicy["admissionNumbers"];
export type AdmissionNumberSeries = AdmissionNumberRule["series"];
export type RollPolicyChanges = ApiBody<"/academics/enrollments/policy", "patch">;
export type AdmissionNumberRuleInput = NonNullable<RollPolicyChanges["admissionNumbers"]>;

export const ROLL_POLICY_PATH = "/academics/enrollments/policy";
export const ENROLLMENTS_PATH = "/academics/enrollments";

export const updateRollPolicy = (body: RollPolicyChanges) => api.patch<RollNumberPolicy>(ROLL_POLICY_PATH, body);

/* Exactly one: a section, every section of a class, or every section of the year */
export type RollTarget = { sectionId: string } | { classId: string } | { all: true };

/* POST /roll-number-assignments: the report (dryRun: a preview with each section's new order) */
export type RollAssignment = Schemas["RollNumberAssignment"];
export type RollSectionReport = RollAssignment["sections"][number];
export type RollOrderRow = NonNullable<RollSectionReport["order"]>[number];

/* The year comes from the header switcher (X-Academic-Year-Id). dryRun: nothing is saved. */
export const assignRollNumbers = ({ target, dryRun }: { target: RollTarget; dryRun?: boolean }) =>
  api.post<RollAssignment>(`${ENROLLMENTS_PATH}/roll-number-assignments`, {
    ...target,
    ...(dryRun ? { dryRun: true } : {})
  });
