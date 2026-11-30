/* Privacy (AUD-016, AUD-034, AUD-122): Admin › Privacy for the school, My privacy for everyone,
   and each child's Privacy page in the portal (childRoutes, inside the portal layout) */
export { routes, childRoutes } from "./routes";
export { NoticeGate } from "./components/NoticeGate";
export { EraseButton } from "./components/EraseButton";
export { StudentConsentsTab } from "./components/StudentConsentsTab";
export { ConsentsStep } from "./components/ConsentsStep";
export { emptyAdmissionConsents, admissionConsentsPayload, type AdmissionConsentValues } from "./utils/admissionConsents";
export { CONSENT_PURPOSES, PURPOSE_LABELS } from "./api/privacy";
