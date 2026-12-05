import {
  BUILT_IN,
  type AbsenceTreatment,
  type GradingMode,
  type PolicySettings,
  type RankingMethod,
  type RankScope,
  type ResultPolicy,
  type ResultPolicyInput,
  type RoundingMode,
  type SubjectCategory
} from "../api/resultPolicies";

/* Numbers are kept as typed; "" is "not set" (null) for the optional ones */
export type SubjectRow = {
  key: number;
  subjectId: string;
  category: SubjectCategory;
  credits: string;
  isMandatory: boolean;
  minPercent: string;
};

export type PolicyValues = {
  name: string;
  description: string;
  isDefault: boolean;
  gradingMode: GradingMode;
  gradeScaleId: string;
  coScholasticScaleId: string;
  gpaScale: string;
  usePaperPassMarks: boolean;
  subjectMinPercent: string;
  requirePassingGrade: boolean;
  requireComponentPass: boolean;
  overallMinPercent: string;
  maxCompartmentSubjects: string;
  graceMaxPerSubject: string;
  graceMaxTotal: string;
  graceCountsInTotal: boolean;
  bestOfSubjects: string;
  absentTreatment: AbsenceTreatment;
  medicalTreatment: AbsenceTreatment;
  exemptTreatment: AbsenceTreatment;
  rankingMethod: RankingMethod;
  rankScope: RankScope;
  rankFailedStudents: boolean;
  showRankToStudents: boolean;
  percentageDecimals: string;
  gpaDecimals: string;
  roundingMode: RoundingMode;
  subjects: SubjectRow[];
};

let seq = 0;
/* A fresh key for a subject rule row */
export const nextRowKey = () => ++seq;
const str = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

export const toValues = (p: (PolicySettings & Partial<ResultPolicy>) | null): PolicyValues => {
  const s = p ?? BUILT_IN;
  return {
    name: p?.name ?? "",
    description: p?.description ?? "",
    isDefault: !!p?.isDefault,
    gradingMode: s.gradingMode,
    gradeScaleId: s.gradeScaleId ?? "",
    coScholasticScaleId: s.coScholasticScaleId ?? "",
    gpaScale: str(s.gpaScale),
    usePaperPassMarks: s.usePaperPassMarks,
    subjectMinPercent: str(s.subjectMinPercent),
    requirePassingGrade: s.requirePassingGrade,
    requireComponentPass: s.requireComponentPass,
    overallMinPercent: str(s.overallMinPercent),
    maxCompartmentSubjects: str(s.maxCompartmentSubjects),
    graceMaxPerSubject: str(s.graceMaxPerSubject),
    graceMaxTotal: str(s.graceMaxTotal),
    graceCountsInTotal: s.graceCountsInTotal,
    bestOfSubjects: str(s.bestOfSubjects),
    absentTreatment: s.absentTreatment,
    medicalTreatment: s.medicalTreatment,
    exemptTreatment: s.exemptTreatment,
    rankingMethod: s.rankingMethod,
    rankScope: s.rankScope,
    rankFailedStudents: s.rankFailedStudents,
    showRankToStudents: s.showRankToStudents,
    percentageDecimals: str(s.percentageDecimals),
    gpaDecimals: str(s.gpaDecimals),
    roundingMode: s.roundingMode,
    subjects: (p?.subjects ?? []).map(r => ({
      key: nextRowKey(),
      subjectId: r.subjectId,
      category: r.category,
      credits: str(r.credits),
      isMandatory: r.isMandatory,
      minPercent: str(r.minPercent)
    }))
  };
};

export const num = (s: string) => (s.trim() === "" ? null : Number(s));

/* The whole policy as the API takes it */
export const toBody = (v: PolicyValues): ResultPolicyInput => {
  const pf = v.gradingMode === "PASS_FAIL";
  return {
    name: v.name.trim(),
    description: v.description.trim(),
    isDefault: v.isDefault,
    gradingMode: v.gradingMode,
    gradeScaleId: v.gradeScaleId || null,
    coScholasticScaleId: v.coScholasticScaleId || null,
    gpaScale: v.gradingMode === "GPA" ? num(v.gpaScale) : null,
    usePaperPassMarks: v.usePaperPassMarks,
    subjectMinPercent: num(v.subjectMinPercent),
    requirePassingGrade: v.requirePassingGrade,
    requireComponentPass: v.requireComponentPass,
    overallMinPercent: num(v.overallMinPercent),
    maxCompartmentSubjects: num(v.maxCompartmentSubjects) ?? 0,
    graceMaxPerSubject: num(v.graceMaxPerSubject) ?? 0,
    graceMaxTotal: num(v.graceMaxTotal) ?? 0,
    graceCountsInTotal: v.graceCountsInTotal,
    bestOfSubjects: num(v.bestOfSubjects),
    absentTreatment: v.absentTreatment,
    medicalTreatment: v.medicalTreatment,
    exemptTreatment: v.exemptTreatment,
    /* A pass/fail result is never ranked */
    rankingMethod: pf ? "NONE" : v.rankingMethod,
    rankScope: v.rankScope,
    rankFailedStudents: v.rankFailedStudents,
    showRankToStudents: v.showRankToStudents,
    percentageDecimals: num(v.percentageDecimals) ?? 2,
    gpaDecimals: num(v.gpaDecimals) ?? 2,
    roundingMode: v.roundingMode,
    subjects: v.subjects
      .filter(r => r.subjectId)
      .map(r => ({
        subjectId: r.subjectId,
        category: r.category,
        credits: num(r.credits) ?? 1,
        isMandatory: r.category === "CO_SCHOLASTIC" ? false : r.isMandatory,
        minPercent: num(r.minPercent)
      }))
  };
};

/* Only what changed, for PATCH */
export const diff = (before: ResultPolicyInput, now: ResultPolicyInput): ResultPolicyInput => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(now))
    if (JSON.stringify(v) !== JSON.stringify((before as Record<string, unknown>)[k])) out[k] = v;
  return out as ResultPolicyInput;
};

/* The field errors of the form, keyed by field ("subjects" for the subject rules) */
export const validatePolicy = (values: PolicyValues): Record<string, string> => {
  const e: Record<string, string> = {};
  const range = (
    k: keyof PolicyValues & string,
    min: number,
    max: number,
    opts: { int?: boolean; required?: boolean } = {}
  ) => {
    const raw = (values[k] as string).trim();
    if (raw === "") {
      if (opts.required) e[k] = "is required";
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max || (opts.int && !Number.isInteger(n)))
      e[k] = `${opts.int ? "A whole number" : "A number"} from ${min} to ${max}`;
  };
  if (!values.name.trim()) e.name = "Give the policy a name";
  if (values.gradingMode === "GPA") range("gpaScale", 0.5, 10, { required: true });
  range("subjectMinPercent", 0, 100);
  range("overallMinPercent", 0, 100);
  range("maxCompartmentSubjects", 0, 20, { int: true });
  range("graceMaxPerSubject", 0, 100);
  range("graceMaxTotal", 0, 100);
  if (
    !e.graceMaxPerSubject &&
    !e.graceMaxTotal &&
    (num(values.graceMaxPerSubject) ?? 0) > (num(values.graceMaxTotal) ?? 0)
  )
    e.graceMaxPerSubject = "Can't be more than the total grace";
  range("bestOfSubjects", 1, 30, { int: true });
  range("percentageDecimals", 0, 4, { int: true });
  range("gpaDecimals", 0, 4, { int: true });
  const ids = values.subjects.map(r => r.subjectId).filter(Boolean);
  if (new Set(ids).size !== ids.length) e.subjects = "Each subject can have only one rule";
  else if (
    values.subjects.some(
      r => r.subjectId && r.credits.trim() !== "" && !(Number(r.credits) > 0 && Number(r.credits) <= 99)
    )
  )
    e.subjects = "Credits are a number above 0, up to 99";
  else if (
    values.subjects.some(r => r.minPercent.trim() !== "" && !(Number(r.minPercent) >= 0 && Number(r.minPercent) <= 100))
  )
    e.subjects = "A subject's own minimum is a % from 0 to 100";
  return e;
};

/* Keys per tab, for the error counts on the tabs */
export const TAB_KEYS = {
  grading: ["name", "description", "gradingMode", "gradeScaleId", "coScholasticScaleId", "gpaScale"],
  pass: ["usePaperPassMarks", "subjectMinPercent", "requirePassingGrade", "requireComponentPass", "overallMinPercent"],
  grace: ["maxCompartmentSubjects", "graceMaxPerSubject", "graceMaxTotal", "graceCountsInTotal"],
  absences: ["bestOfSubjects", "absentTreatment", "medicalTreatment", "exemptTreatment"],
  ranking: [
    "rankingMethod",
    "rankScope",
    "rankFailedStudents",
    "showRankToStudents",
    "percentageDecimals",
    "gpaDecimals",
    "roundingMode"
  ],
  subjects: ["subjects"]
} as const;
