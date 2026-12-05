import type { ChangeEventHandler, ReactNode } from "react";
import { Select } from "@/common/ui";
import { useSectionOptions } from "../hooks/useSectionOptions";

/* Pick a section of the header's year (searchable when the school has many) */
export function SectionSelect({
  label = "Section",
  value,
  onChange,
  placeholder,
  required,
  error,
  hint,
  disabled,
  className,
  classId
}: {
  label?: ReactNode;
  value: string;
  onChange: ChangeEventHandler<HTMLSelectElement>;
  placeholder?: string;
  required?: boolean;
  error?: string | null;
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
  /* Only this class's sections */
  classId?: string;
}) {
  const { options, byId, isLoading } = useSectionOptions();
  const shown = classId ? options.filter(o => byId.get(o.value)?.classId === classId) : options;
  return (
    <Select
      label={label}
      value={value}
      onChange={onChange}
      options={shown}
      placeholder={isLoading ? "Loading sections…" : (placeholder ?? "Pick a section")}
      required={required}
      error={error}
      hint={hint}
      disabled={disabled}
      className={className}
    />
  );
}
