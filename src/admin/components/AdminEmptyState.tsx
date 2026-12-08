import type { ReactNode } from "react";

type Props = { title: string; description: string; marker?: string; action?: ReactNode; className?: string };

export function AdminEmptyState({ title, description, marker = "01", action, className = "" }: Props) {
  return <div className={`admin-panel admin-empty-state ${className}`.trim()}>
    <span className="admin-empty-mark" aria-hidden="true">{marker}</span><h2>{title}</h2><p>{description}</p>{action}
  </div>;
}
