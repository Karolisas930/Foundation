import { SERVICE_COUNTRIES } from "@/lib/geo/countries";

interface Props {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Native select keeps it light and works well on phones. */
export function CountrySelect({ value, onChange, disabled, id = "country", className }: Props) {
  return (
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={
        className ??
        "intake-input h-11 w-full rounded-md border border-white/10 bg-transparent px-3 text-base text-white"
      }
    >
      {SERVICE_COUNTRIES.map((c) => (
        <option key={c.code} value={c.code} className="text-slate-900">
          {c.flag} {c.name}
        </option>
      ))}
    </select>
  );
}
