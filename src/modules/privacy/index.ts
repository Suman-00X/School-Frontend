/* Privacy (AUD-016, AUD-034, AUD-122): the public API for other modules and the app shell (its
   pages, with each child's Privacy page in the portal: ./routes.tsx) */
export { NoticeGate } from "./components/NoticeGate";
export { EraseButton } from "./components/EraseButton";
export { StudentConsentsTab } from "./components/StudentConsentsTab";
export { ConsentsStep } from "./components/ConsentsStep";
export {
  emptyAdmissionConsents,
  admissionConsentsPayload,
  type AdmissionConsentValues
} from "./utils/admissionConsents";
export { CONSENT_PURPOSES, PURPOSE_LABELS } from "./api/privacy";
