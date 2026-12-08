type Props = { children: string; className?: string };

export function AdminLoadingState({ children, className = "" }: Props) {
  return <div className={`admin-loading-block ${className}`.trim()} role="status" aria-live="polite">
    <span className="admin-loader" aria-hidden="true"/><span>{children}</span>
  </div>;
}
