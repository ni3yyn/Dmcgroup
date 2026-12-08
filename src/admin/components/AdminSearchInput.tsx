import { useId } from "react";

type Props = { value: string; onChange: (value: string) => void; placeholder: string; label: string; className?: string; maxLength?: number };

export function AdminSearchInput({ value, onChange, placeholder, label, className = "", maxLength = 180 }: Props) {
  const inputId = useId();
  return <div className={`admin-search ${className}`.trim()}>
    <label className="admin-search-icon" htmlFor={inputId} aria-label={label}><span aria-hidden="true">⌕</span></label>
    <input id={inputId} type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={label} autoComplete="off" maxLength={maxLength} dir="auto"/>
    {value && <button type="button" className="admin-search-clear" onClick={() => onChange("")} aria-label="مسح البحث">×</button>}
  </div>;
}
