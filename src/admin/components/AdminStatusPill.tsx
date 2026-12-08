const labels: Record<string, string> = {
  new: "جديد", in_progress: "قيد المتابعة", quoted: "تم التسعير", won: "مكتمل",
  lost: "غير متابع", archived: "مؤرشف", draft: "مسودة", published: "منشور",
};

type Props = { status: string; label?: string; className?: string };

export function AdminStatusPill({ status, label, className = "" }: Props) {
  const safeStatus = status.toLocaleLowerCase().replace(/[^a-z_]/g, "");
  return <span className={`admin-status-pill admin-status-pill--${safeStatus} ${className}`.trim()}>{label || labels[status] || status}</span>;
}
