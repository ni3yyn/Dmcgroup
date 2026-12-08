import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  children: ReactNode;
  variant?: "primary" | "outline" | "quiet";
  icon?: ReactNode;
  loading?: boolean;
  loadingText?: string;
};

export function AdminButton({ children, variant = "primary", icon, loading = false, loadingText, className = "", disabled, type = "button", ...props }: Props) {
  const variantClass = variant === "outline" ? "admin-outline-button" : variant === "quiet" ? "admin-text-button" : "admin-primary-button";
  return <button {...props} type={type} className={`${variantClass} ${className}`.trim()} disabled={disabled || loading} aria-busy={loading || undefined}>
    {loading && <span className="admin-button-spinner" aria-hidden="true"/>}
    {loading && loadingText ? loadingText : children}
    {icon && <span className="admin-button-icon" aria-hidden="true">{icon}</span>}
  </button>;
}
