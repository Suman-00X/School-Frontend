import type { Account } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import { compact } from "@/common/hooks";
import { todayIso } from "@/common/utils/format";

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME"] as const;
export const PARENT_RELATIONS = ["FATHER", "MOTHER", "GUARDIAN"] as const;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

/* Common teacher qualifications (stored as the text shown). Anything else can be typed in the dropdown. */
export const TEACHER_QUALIFICATIONS: { value: string; description?: string }[] = [
  { value: "NTT", description: "Nursery Teacher Training" },
  { value: "D.El.Ed", description: "Diploma in Elementary Education" },
  { value: "B.El.Ed", description: "Bachelor of Elementary Education" },
  { value: "B.Ed", description: "Bachelor of Education" },
  { value: "M.Ed", description: "Master of Education" },
  { value: "B.P.Ed", description: "Bachelor of Physical Education" },
  { value: "M.P.Ed", description: "Master of Physical Education" },
  { value: "Graduate", description: "B.A., B.Sc., B.Com. or similar" },
  { value: "Post-graduate", description: "M.A., M.Sc., M.Com. or similar" },
  { value: "M.Phil" },
  { value: "Ph.D" }
];

/* Form values are strings; "" means not set */
export type PersonValues = {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  dob: string;
  address: string;
};

export type EmploymentValues = {
  qualification: string;
  joiningDate: string;
  employmentType: string;
  bloodGroup: string;
  description: string;
};

export const emptyPerson = (): PersonValues => ({
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  gender: "",
  dob: "",
  address: ""
});

export const emptyEmployment = (): EmploymentValues => ({
  qualification: "",
  joiningDate: "",
  employmentType: "",
  bloodGroup: "",
  description: ""
});

/* An account's details as form values (for the edit form) */
export const personFromAccount = (a: Partial<Account>): PersonValues => ({
  firstName: a.firstName ?? "",
  middleName: a.middleName ?? "",
  lastName: a.lastName ?? "",
  email: a.email ?? "",
  phone: a.phone ?? "",
  gender: a.gender ?? "",
  dob: a.dob ?? "",
  address: a.address ?? ""
});

export const employmentFrom = (p: Partial<Record<keyof EmploymentValues, unknown>>): EmploymentValues => ({
  qualification: (p.qualification as string) ?? "",
  joiningDate: (p.joiningDate as string) ?? "",
  employmentType: (p.employmentType as string) ?? "",
  bloodGroup: (p.bloodGroup as string) ?? "",
  description: (p.description as string) ?? ""
});

/* The person and employment fields of the create bodies (staff and teachers also need the email) */
export type PersonBody = ApiBody<"/users/students", "post">["user"];
export type EmploymentBody = Pick<
  ApiBody<"/users/teachers/{teacherId}", "patch">,
  "qualification" | "joiningDate" | "employmentType" | "bloodGroup" | "description"
>;

/* POST bodies leave unset optional fields out (the API rejects "" for phone, dates, enums).
   validatePerson has checked the names; gender and employment type come from fixed choices. */
export const personPayload = (v: PersonValues) => compact({ ...v, email: v.email.trim() }) as PersonBody;
export const employmentPayload = (v: EmploymentValues) => compact(v) as EmploymentBody;

/* Validation errors on a nested body ("user.email") back onto flat form fields ("email") */
export const nestedFieldMap = (prefix: string, keys: string[]) =>
  Object.fromEntries(keys.map(k => [`${prefix}.${k}`, k]));

export const PERSON_KEYS = Object.keys(emptyPerson());
export const EMPLOYMENT_KEYS = Object.keys(emptyEmployment());

/* Which contact a person needs (AUD-013): staff and teachers sign in with their email; a student
   needs neither; a parent needs an email or a mobile number, so the school can reach them */
export type ContactRule = "email" | "none" | "emailOrPhone";

/* A school-issued sign-in name, as the API checks it (stored lower-case) */
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/;
export const USERNAME_HINT = "3–40 lower-case letters, digits, dot, dash or underscore";

/* The client-side checks Next/Save runs before calling the API */
export function validatePerson(v: PersonValues, contact: ContactRule = "email"): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.firstName.trim()) e.firstName = "is required";
  if (!v.lastName.trim()) e.lastName = "is required";
  if (!v.email.trim()) {
    if (contact === "email") e.email = "is required";
    else if (contact === "emailOrPhone" && !v.phone.trim())
      e.phone = "or email is required: the school needs a way to reach the parent";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "must be a valid email";
  if (v.phone && !/^[+0-9 ()-]{5,20}$/.test(v.phone)) e.phone = "must be a valid phone number";
  /* The API refuses the same (AUD-059); a student's age is also checked against the class on admission */
  if (v.dob && v.dob > todayIso()) e.dob = "can't be in the future";
  else if (v.dob && v.dob < "1900-01-01") e.dob = "must be 1900-01-01 or later";
  return e;
}

/* The account can sign in with a password: hasPassword comes from the API (seeded and imported
   accounts have one without a passwordChangedAt); older answers fall back to the date */
export const hasPassword = (a: Pick<Account, "passwordChangedAt" | "hasPassword">) =>
  a.hasPassword ?? !!a.passwordChangedAt;

/* "Password set" in account details: when it was set, "Yes" when the date was not recorded, or `notYet` */
export const passwordSetText = (
  a: Pick<Account, "passwordChangedAt" | "hasPassword">,
  notYet: string,
  format: (iso: string) => string
) => (a.passwordChangedAt ? format(a.passwordChangedAt) : hasPassword(a) ? "Yes" : notYet);
