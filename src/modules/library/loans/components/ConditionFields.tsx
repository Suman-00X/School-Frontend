import { Field, RadioGroup, TextInput } from "@/common/ui";
import { useSchoolCurrency } from "@/common/hooks";
import type { ReturnCondition } from "../../shared/api/types";

/* Return conditions, explained */
export function ConditionFields({
  condition,
  onCondition,
  damageCharge,
  onDamageCharge,
  damageError,
  disabled
}: {
  condition: ReturnCondition;
  onCondition: (c: ReturnCondition) => void;
  damageCharge: string;
  onDamageCharge: (v: string) => void;
  damageError?: string;
  disabled?: boolean;
}) {
  const currency = useSchoolCurrency();
  return (
    <>
      <Field label="Condition">
        <RadioGroup<ReturnCondition>
          aria-label="Condition"
          value={condition}
          onChange={onCondition}
          disabled={disabled}
          options={[
            { value: "OK", label: "Fine", description: "Back on the shelf, or held for the next reader" },
            { value: "DAMAGED", label: "Damaged", description: "Charge for repair or replacement" },
            { value: "LOST", label: "Lost", description: "Charges the replacement cost (price, fees, late fine)" }
          ]}
        />
      </Field>
      {/* Always here (disabled unless damaged), so choosing a condition moves nothing */}
      <TextInput
        label={`Damage charge (${currency})`}
        inputMode="decimal"
        value={damageCharge}
        onChange={e => onDamageCharge(e.target.value)}
        disabled={disabled || condition !== "DAMAGED"}
        error={damageError}
        hint={
          condition === "DAMAGED"
            ? "Optional; blank charges nothing"
            : condition === "LOST"
              ? "The lost charge follows the library policy"
              : "Only for a damaged return"
        }
      />
    </>
  );
}
