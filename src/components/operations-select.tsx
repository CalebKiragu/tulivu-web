import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { Field, Select } from "./ui";

export function OperationsSelect({ label, children, id, ...props }: ComponentProps<typeof Select> & { id: string; label: string }) {
  return (
    <Field label={label} htmlFor={id} className="min-w-0">
      <div className="relative">
        <Select id={id} {...props} className="min-w-0">{children}</Select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-forest" />
      </div>
    </Field>
  );
}

export function BusinessFilter({ items, value, onChange, all = true }: {
  items: { id: string; name: string }[];
  value: string;
  onChange: (value: string) => void;
  all?: boolean;
}) {
  return (
    <OperationsSelect id="ops-business-filter" label="Business" value={value} onChange={(event) => onChange(event.target.value)} disabled={items.length === 0}>
      {all ? <option value="">All businesses</option> : items.length === 0 && <option value="">No businesses</option>}
      {items.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </OperationsSelect>
  );
}
