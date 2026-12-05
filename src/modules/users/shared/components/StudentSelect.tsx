import type { ChangeEventHandler, ReactNode } from "react";
import { Select } from "@/common/ui";
import { useStudentSearch } from "../api/studentSearch";

/* Pick one student by name or admission number (searched on the server as the person types).
   onChange gets the id like a native select; the record is useStudentRecord(id). */
export function StudentSelect({
  label = "Student",
  value,
  onChange,
  placeholder,
  required,
  error,
  hint,
  disabled,
  className,
  exclude = []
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
  exclude?: string[];
}) {
  const { options, onSearch, isLoading, allowed } = useStudentSearch([value]);
  const shown = exclude.length ? options.filter(o => o.value === value || !exclude.includes(o.value)) : options;
  return (
    <Select
      label={label}
      value={value}
      onChange={onChange}
      options={shown}
      onSearch={onSearch}
      placeholder={
        !allowed
          ? "You can't list students"
          : isLoading && !value
            ? "Loading students…"
            : (placeholder ?? "Search by name or admission number")
      }
      required={required}
      error={error}
      hint={hint}
      disabled={disabled || !allowed}
      className={className}
    />
  );
}
