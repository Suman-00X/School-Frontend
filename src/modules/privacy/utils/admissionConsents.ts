import { CONSENT_PURPOSES, type AdmissionConsent, type ConsentPurpose } from "../api/privacy";

/* The admission wizard's consent step (AUD-034): per purpose, what the parents decided on the
   admission form, and which parent on the form decided */
export type AdmissionConsentValues = {
  decisions: Record<ConsentPurpose, "GIVEN" | "REFUSED" | "">;
  parentIndex: string;
};

export const emptyAdmissionConsents = (): AdmissionConsentValues => ({
  decisions: Object.fromEntries(CONSENT_PURPOSES.map(p => [p, ""])) as AdmissionConsentValues["decisions"],
  parentIndex: ""
});

export const admissionConsentsPayload = (values: AdmissionConsentValues): AdmissionConsent[] =>
  CONSENT_PURPOSES.filter(p => values.decisions[p]).map(purpose => ({
    purpose,
    status: values.decisions[purpose] as "GIVEN" | "REFUSED",
    ...(values.parentIndex !== "" && { givenByParentIndex: Number(values.parentIndex) })
  }));
