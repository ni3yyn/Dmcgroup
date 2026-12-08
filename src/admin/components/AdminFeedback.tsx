type Props = { message: string; tone?: "error" | "success" | "notice"; className?: string };

export function AdminFeedback({ message, tone = "notice", className = "" }: Props) {
  if (!message) return null;
  const role = tone === "error" ? "alert" : "status";
  return <div className={`admin-inline-alert admin-inline-alert--${tone} ${className}`.trim()} role={role} aria-live={tone === "error" ? "assertive" : "polite"}>
    <span className="admin-feedback-mark" aria-hidden="true">{tone === "success" ? "✓" : tone === "error" ? "!" : "i"}</span><span>{message}</span>
  </div>;
}
