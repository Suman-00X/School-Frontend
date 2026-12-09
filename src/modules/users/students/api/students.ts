import { api, segment } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";

export const STUDENTS_PATH = "/users/students";

/* Types generated from the API's OpenAPI document (npm run api:types). The directory fields come
   to everyone who may read students. The sensitive ones (blood group to notes) come only on a
   single record and only with users.students.readSensitive; the account's email and phone only
   with users.students.readContact (the keys are absent otherwise). */
export type Student = Schemas["Student"];
/* What an edit answers: the profile without `user` (callers refetch) */
export type StudentProfile = Schemas["StudentProfile"];
export type StudentFilters = ApiQuery<"/users/students">;

export type ParentRelation = Schemas["StudentParentLink"]["relation"];

export type StudentLoginMode = Student["studentLogin"];
export const STUDENT_LOGIN_OPTIONS: { value: StudentLoginMode; label: string; description: string }[] = [
  { value: "CLASS", label: "Follow the class", description: "As the class is set (Academics › Classes)" },
  { value: "ALLOWED", label: "Allowed", description: "The student has their own sign-in" },
  { value: "NONE", label: "No own sign-in", description: "Parents follow the child through their account" }
];
export const studentLoginLabel = (mode: StudentLoginMode | undefined) =>
  STUDENT_LOGIN_OPTIONS.find(o => o.value === (mode ?? "CLASS"))!.label;

/* Social category and religion are codes of fixed lists (the API's SOCIAL_CATEGORIES and
   RELIGIONS, AUD-143; they follow UDISE+). A student saved before the lists may hold free text:
   it is shown as it is, and the edit form offers it until a code is picked. */
export const SOCIAL_CATEGORY_OPTIONS = [
  { value: "GENERAL", label: "General" },
  { value: "SC", label: "SC" },
  { value: "ST", label: "ST" },
  { value: "OBC", label: "OBC" }
];
export const RELIGION_OPTIONS = [
  { value: "HINDU", label: "Hindu" },
  { value: "MUSLIM", label: "Muslim" },
  { value: "CHRISTIAN", label: "Christian" },
  { value: "SIKH", label: "Sikh" },
  { value: "BUDDHIST", label: "Buddhist" },
  { value: "PARSI", label: "Parsi" },
  { value: "JAIN", label: "Jain" },
  { value: "OTHER", label: "Other" }
];
const labelIn = (options: { value: string; label: string }[], value: string | null | undefined) =>
  value ? (options.find(o => o.value === value)?.label ?? value) : value;
export const socialCategoryLabel = (value: string | null | undefined) => labelIn(SOCIAL_CATEGORY_OPTIONS, value);
export const religionLabel = (value: string | null | undefined) => labelIn(RELIGION_OPTIONS, value);

/* A student ↔ parent link */
export type ParentLink = Schemas["StudentParentLink"];

/* GET /users/students/:id/parents rows (the parent's occupation and income are on the parent's own record) */
export type StudentParent = Schemas["StudentParent"];

/* Profile form values ("" = not set). The admission number is not one: the server generates
   it on admission (ADM26-0001) and it never changes */
export type StudentProfileValues = {
  admissionDate: string;
  bloodGroup: string;
  category: string;
  religion: string;
  motherTongue: string;
  pen: string;
  apaarId: string;
  apaarConsentOn: string;
  description: string;
  /* Why there is no parent or guardian on record (AUD-136; set at admission, edited on the profile) */
  noGuardianReason: string;
  /* "CLASS" | "ALLOWED" | "NONE" (never empty) */
  studentLogin: string;
};

export const STUDENT_PROFILE_KEYS = [
  "admissionDate",
  "bloodGroup",
  "category",
  "religion",
  "motherTongue",
  "pen",
  "apaarId",
  "apaarConsentOn",
  "description",
  "noGuardianReason",
  "studentLogin"
];
/* Fields that may be emptied on edit (the admission date can't be cleared once set) */
export const STUDENT_PROFILE_TEXT_KEYS = [
  "bloodGroup",
  "category",
  "religion",
  "motherTongue",
  "pen",
  "apaarId",
  "apaarConsentOn",
  "description",
  "noGuardianReason"
];
/* Emptied by sending null (an id entered by mistake) */
export const STUDENT_PROFILE_NULLABLE_KEYS = ["pen", "apaarId", "apaarConsentOn"];

export const ADMISSION_TYPES = ["NEW", "PROMOTED", "REPEAT"] as const;

/* POST /users/students; consents: what the parents decided on the form (privacy, AUD-034), a
   parent by position in `parents` */
export type AdmissionBody = ApiBody<"/users/students", "post">;
export type AdmissionParent = NonNullable<AdmissionBody["parents"]>[number];

/* The student with the parent links and the enrollment created */
export type AdmissionResult = Schemas["StudentAdmission"];

export type StudentProfileBody = ApiBody<"/users/students/{studentId}", "patch">;
export type LinkParentBody = ApiBody<"/users/students/{studentId}/parents", "post">;

export const useStudents = (query: StudentFilters, enabled = true) =>
  useApiList<Student>(STUDENTS_PATH, query, { enabled });
export const useStudent = (studentId: string | undefined) =>
  useApiGet<Student>(studentId ? `${STUDENTS_PATH}/${segment(studentId)}` : null);

export const useStudentParents = (studentId: string | null | undefined, enabled = true) =>
  useApiList<StudentParent>(
    `${STUDENTS_PATH}/${studentId ? segment(studentId) : ""}/parents`,
    { limit: 100 },
    { enabled: !!studentId && enabled }
  );

export const admitStudent = (body: AdmissionBody) => api.post<AdmissionResult>(STUDENTS_PATH, body);

export const updateStudent = ({
  studentId,
  version,
  ...body
}: StudentProfileBody & { studentId: string; version?: string }) =>
  api.patch<StudentProfile>(`${STUDENTS_PATH}/${segment(studentId)}`, body, { version });

export const linkParent = ({ studentId, ...body }: LinkParentBody & { studentId: string }) =>
  api.post<ParentLink>(`${STUDENTS_PATH}/${segment(studentId)}/parents`, body);

export const unlinkParent = ({ studentId, parentId }: { studentId: string; parentId: string }) =>
  api.delete<null>(`${STUDENTS_PATH}/${segment(studentId)}/parents/${segment(parentId)}`);

export const emptyStudentProfile = (): StudentProfileValues => ({
  admissionDate: "",
  bloodGroup: "",
  category: "",
  religion: "",
  motherTongue: "",
  pen: "",
  apaarId: "",
  apaarConsentOn: "",
  description: "",
  noGuardianReason: "",
  studentLogin: "CLASS"
});

export const studentProfileFrom = (s: Partial<Student>): StudentProfileValues => ({
  admissionDate: s.admissionDate ?? "",
  bloodGroup: s.bloodGroup ?? "",
  category: s.category ?? "",
  religion: s.religion ?? "",
  motherTongue: s.motherTongue ?? "",
  pen: s.pen ?? "",
  apaarId: s.apaarId ?? "",
  apaarConsentOn: s.apaarConsentOn ?? "",
  description: s.description ?? "",
  noGuardianReason: s.noGuardianReason ?? "",
  studentLogin: s.studentLogin ?? "CLASS"
});

export function validateStudentProfile(v: StudentProfileValues): Record<string, string> {
  const e: Record<string, string> = {};
  if (v.admissionDate && !/^\d{4}-\d{2}-\d{2}$/.test(v.admissionDate)) e.admissionDate = "must be a date (YYYY-MM-DD)";
  if (v.pen.trim() && !/^\d{11}$/.test(v.pen.trim())) e.pen = "The PEN has 11 digits";
  if (v.apaarId.trim() && !/^\d{12}$/.test(v.apaarId.trim())) e.apaarId = "The APAAR id has 12 digits";
  return e;
}
