/* academics/certificates: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* The portal's certificates page (PO-13) shows them with the same viewer */
export { CertificatePreview } from "./components/CertificatePreview";
export { openPdf, TYPE_ORDER, TYPE_SHORT, type CertificateType } from "./api/certificates";
