import type { ReactNode } from "react";

type Props = { title: string; description?: string; level?: "h2" | "h3"; action?: ReactNode; className?: string };

export function AdminSectionHeading({ title, description, level = "h2", action, className = "" }: Props) {
  const Heading = level;
  return <div className={`admin-panel-heading ${className}`.trim()}>
    <div><Heading>{title}</Heading>{description && <p>{description}</p>}</div>{action}
  </div>;
}
