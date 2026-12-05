/* finance/concessions: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* For the student account (FI-11): grant one student a concession */
export { GrantDialog } from "./components/GrantDialog";
export {
  valueLabel as concessionValueLabel,
  CATEGORY_LABELS as CONCESSION_CATEGORY_LABELS,
  type Grant as ConcessionGrant
} from "./api/concessions";
