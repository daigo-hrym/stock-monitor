import Link from "next/link";

type EmptyStateProps = {
  title: string;
  reason: string;
  actionLabel: string;
  actionHref: string;
  compact?: boolean;
};

export function EmptyState({
  title,
  reason,
  actionLabel,
  actionHref,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-xl border border-dashed border-slate-300 bg-white/80 ${
        compact ? "p-5" : "p-8"
      }`}
    >
      <h3 className="font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
        {reason}
      </p>
      <Link
        href={actionHref}
        className="mt-4 inline-flex rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
