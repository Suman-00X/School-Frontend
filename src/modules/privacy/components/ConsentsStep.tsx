import "../privacy.css";
import { Card, RadioGroup, Select } from "@/common/ui";
import { CONSENT_PURPOSES, PURPOSE_LABELS } from "../api/privacy";
import type { AdmissionConsentValues } from "../utils/admissionConsents";

/* The admission wizard's consent step (AUD-034) */
export function ConsentsStep({
  values,
  parents,
  onChange,
  error
}: {
  values: AdmissionConsentValues;
  /* The parents on the form, in order */
  parents: string[];
  onChange: (values: AdmissionConsentValues) => void;
  error?: string | null;
}) {
  return (
    <Card
      title="Consents"
      subtitle="What the parents decided on the admission form. Leave a purpose unanswered if it was not asked; parents can change the optional ones later in the app."
    >
      <div className="stack">
        <Select
          label="Decided by"
          value={values.parentIndex}
          placeholder={parents.length ? "Choose a parent on this form" : "No parent on this form"}
          options={parents.map((name, i) => ({ value: String(i), label: name }))}
          onChange={e => onChange({ ...values, parentIndex: e.target.value })}
        />
        {CONSENT_PURPOSES.map(purpose => (
          <div key={purpose} className="consent-row">
            <div>{PURPOSE_LABELS[purpose].label}</div>
            <RadioGroup
              aria-label={PURPOSE_LABELS[purpose].label}
              value={values.decisions[purpose]}
              onChange={status => onChange({ ...values, decisions: { ...values.decisions, [purpose]: status } })}
              options={[
                { value: "GIVEN", label: "Given" },
                { value: "REFUSED", label: "Refused" }
              ]}
            />
          </div>
        ))}
        {error && <p className="field-error">{error}</p>}
      </div>
    </Card>
  );
}
