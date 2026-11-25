"use client";

import { useField, useFormFields } from "@payloadcms/ui";

export function ShowcaseSelect({
  path,
  label,
  options,
}: {
  path: string;
  label: string;
  options: { value: string; label: string }[];
}) {
  const { value, setValue } = useField<string | null>({ path });
  const kind = useFormFields(([fields]) => fields.kind?.value);
  if (kind !== "storybook_pdf") return null;

  const hasCurrentOption = options.some((option) => option.value === value);

  return (
    <div className="field-type text">
      <label className="field-label" htmlFor={`field-${path}`}>{label}</label>
      <select
        id={`field-${path}`}
        value={value ?? ""}
        onChange={(event) => setValue(event.target.value || null)}
        style={{
          width: "100%",
          minHeight: "40px",
          padding: "0 10px",
          border: "1px solid var(--theme-border-color)",
          background: "var(--theme-input-bg)",
          color: "var(--theme-text)",
        }}
      >
        <option value="">—</option>
        {value && !hasCurrentOption && <option value={value}>{value}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}
