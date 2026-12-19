import { useState } from "react";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { countries } from "@/lib/countries";
import { Field, Input } from "./ui";

export function ContactNumber({ id, label, country, value, onChange }: {
  id: string; label: string; country: string; value: string; onChange: (value: string) => void;
}) {
  const parsed = parsePhoneNumberFromString(value);
  const [selection, setSelection] = useState<string>();
  const selected = countries.find(({ code }) => code === (selection ?? parsed?.country ?? country));
  const dial = selected?.dial ?? (parsed ? `+${parsed.countryCallingCode}` : "+");
  const national = value.startsWith(dial) ? value.slice(dial.length) : value.replace(/^\+/, "");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
      <Field label="Country code" htmlFor={`${id}-country`}>
        <select id={`${id}-country`} className="tulivu-input" value={selected?.code ?? ""} onChange={(event) => {
          const next = countries.find(({ code }) => code === event.target.value);
          if (!next) return;
          setSelection(next.code);
          onChange(national ? next.dial + national : "");
        }}>
          <option value="">Choose code</option>
          {countries.map(({ code, name, dial: prefix }) => <option key={code} value={code}>{prefix} · {name}</option>)}
        </select>
      </Field>
      <Field label={label} htmlFor={id}>
        <Input id={id} type="tel" inputMode="tel" autoComplete="tel-national" value={national}
          onChange={(event) => {
            const digits = event.target.value.replace(/[^\d]/g, "");
            if (!digits || selected) onChange(digits ? dial + digits : "");
          }}
          onBlur={() => {
            if (!selected || !national) return;
            const normalized = parsePhoneNumberFromString(national, selected.code);
            if (normalized?.isPossible() && normalized.countryCallingCode === dial.slice(1)) onChange(normalized.number);
          }}
          disabled={!selected} />
      </Field>
    </div>
  );
}
