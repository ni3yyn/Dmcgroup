import type { ReactNode } from "react";

type Props = { title: string; description: string; aside?: ReactNode; children?: ReactNode };

export function AdminPageHeading({ title, description, aside, children }: Props) {
  return <div className="admin-page-heading">
    <div><h1>{title}</h1><p>{description}</p></div>
    {aside || (children ? <div className="admin-page-heading-actions">{children}</div> : null)}
  </div>;
}
