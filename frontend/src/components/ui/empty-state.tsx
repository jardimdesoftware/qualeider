import Link from "next/link";
import { ReactNode } from "react";

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  /** "compact": sem borda e com menos espaço, para caber dentro de um card de gráfico. */
  variant?: "default" | "compact";
};

export default function EmptyState({
  icon,
  title,
  description,
  actionHref,
  actionLabel,
  variant = "default",
}: EmptyStateProps) {
  const compact = variant === "compact";
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact
          ? "px-2 py-3"
          : "rounded-lg border border-dashed border-gray-300 bg-white p-8"
      }`}
    >
      {icon && <div className="mb-3 text-gray-400">{icon}</div>}
      <h3
        className={
          compact ? "text-base font-semibold" : "text-lg font-semibold"
        }
      >
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      )}
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-4 rounded-md bg-[#2f9e41] px-4 py-2 text-white hover:bg-[#142920] transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
