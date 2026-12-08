import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from "react";

type Props = { title: string; description?: string; children: ReactNode; onClose: () => void; preventClose?: boolean; className?: string };

export function AdminModal({ title, description, children, onClose, preventClose = false, className = "" }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const getFocusable = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      "button, input, textarea, select, a[href], [tabindex]"
    ) || []).filter((element) =>
      element.tabIndex >= 0 &&
      !element.closest('[aria-hidden="true"]') &&
      element.getAttribute("aria-disabled") !== "true" &&
      element.offsetParent !== null
    );
    const frame = window.requestAnimationFrame(() => {
      const close = dialogRef.current?.querySelector<HTMLElement>("[data-modal-close]");
      const first = getFocusable()[0];
      (close || first || dialogRef.current)?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!preventClose) onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = getFocusable();
      if (!focusable.length) { event.preventDefault(); dialogRef.current.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [preventClose]);

  function closeFromBackdrop(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && !preventClose) onCloseRef.current();
  }

  return <div className="admin-modal-backdrop" role="presentation" onMouseDown={closeFromBackdrop}>
    <section ref={dialogRef} className={`admin-editor-modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1}>
      <div className="admin-modal-heading">
        <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        <button className="admin-close-button" type="button" data-modal-close onClick={onClose} disabled={preventClose} aria-label="إغلاق">×</button>
      </div>
      {children}
    </section>
  </div>;
}
