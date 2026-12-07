import type { ReactNode } from "react";

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <span className={"eyebrow" + (light ? " eyebrow-light" : "")}><svg className="eyebrow-mark" viewBox="0 0 28 10" aria-hidden="true"><path d="M1 5H20M23 2L26 5L23 8" /></svg>{children}</span>;
}
