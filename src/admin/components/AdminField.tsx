import type { ReactNode } from "react";

type Props = { label: string; children: ReactNode; required?: boolean; hint?: string; className?: string };

export function AdminField({ label, children, required = false, hint, className = "" }: Props) {
  return <label className={`admin-form-field ${className}`.trim()}>
    <span className="admin-form-field-label">{label}{required && <i aria-hidden="true"> *</i>}</span>
    {children}
    {hint && <small className="admin-form-field-hint">{hint}</small>}
  </label>;
}
