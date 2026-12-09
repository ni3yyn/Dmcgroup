import { Link } from "react-router-dom";

export type AdminStatItem = {
  label: string;
  value: string | number;
  note?: string;
  tone?: "navy" | "gold";
  to?: string;
  onClick?: () => void;
  active?: boolean;
};

type Props = {
  items: readonly AdminStatItem[];
  ariaLabel: string;
};

export function AdminStats({ items, ariaLabel }: Props) {
  return <div className="admin-stats-grid" aria-label={ariaLabel}>
    {items.map((item) => {
      const className = [
        "admin-stat-card",
        item.tone ? `admin-stat-card--${item.tone}` : "",
        item.active ? "is-active" : "",
      ].filter(Boolean).join(" ");
      const cardContent = <>
        <span>{item.label}</span>
        <strong>{item.value}</strong>
        {item.note && <small>{item.note}</small>}
      </>;

      if (item.to) {
        return <Link
          key={item.label}
          to={item.to}
          className={className}
          aria-label={`${item.label}: ${item.value}`}
        >{cardContent}</Link>;
      }

      if (item.onClick) {
        return <button
          key={item.label}
          type="button"
          className={className}
          onClick={item.onClick}
          aria-label={`${item.label}: ${item.value}`}
          aria-pressed={Boolean(item.active)}
        >{cardContent}</button>;
      }

      return <div key={item.label} className={className}>{cardContent}</div>;
    })}
  </div>;
}
