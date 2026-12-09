import type { ReactNode } from "react";

type Props = { label: string; children: ReactNode; htmlFor: string; required?: boolean; hint?: string; className?: string };

export function AdminField({ label, children, htmlFor, required = false, hint, className = "" }: Props) {
  return <div className={`admin-form-field ${className}`.trim()}>
    <label className="admin-form-field-label" htmlFor={htmlFor}><span>{label}</span>{required && <i aria-hidden="true"> *</i>}</label>
    {children}
    {hint && <small className="admin-form-field-hint">{hint}</small>}
  </div>;
}
