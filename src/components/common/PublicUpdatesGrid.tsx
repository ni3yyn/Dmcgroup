import { useEffect, useRef } from "react";

type Props = { children: React.ReactNode; className?: string };

export function PublicUpdatesGrid({ children, className = "" }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      grid.classList.add("is-visible");
      return;
    }
    if (!("IntersectionObserver" in window)) {
      grid.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      grid.classList.add("is-visible");
      observer.disconnect();
    }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  return <div ref={gridRef} className={`public-update-grid public-update-grid--reveal ${className}`.trim()}>
    {children}
  </div>;
}
