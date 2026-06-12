import Link from "next/link";
import type { NotificationSeverity } from "@/domain/dynamic-notifications";

export type NotificationCounts = Record<NotificationSeverity, number>;

type NotificationBellProps = {
  counts: NotificationCounts;
};

const severityLabels: NotificationSeverity[] = [
  "high",
  "medium",
  "low",
  "info",
];

export function NotificationBell({ counts }: NotificationBellProps) {
  const total = severityLabels.reduce(
    (sum, severity) => sum + counts[severity],
    0,
  );
  const urgent = counts.high + counts.medium;

  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-2 xl:flex">
        {severityLabels.map((severity) => (
          <span
            key={severity}
            className="font-mono text-[11px] text-slate-500"
          >
            {severity} unread {counts[severity]}
          </span>
        ))}
      </div>
      <Link
        href="/notifications"
        aria-label={`Unread notifications: ${total}件`}
        title={`Unread high ${counts.high} / medium ${counts.medium} / low ${counts.low} / info ${counts.info}`}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
          urgent > 0
            ? "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.85 23.85 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9a6 6 0 0 0-12 0v.75a8.967 8.967 0 0 1-2.311 6.022 23.85 23.85 0 0 0 5.454 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          />
        </svg>
        {total > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-[10px] font-semibold leading-4 text-white ring-2 ring-white">
            {total > 99 ? "99+" : total}
          </span>
        ) : null}
      </Link>
    </div>
  );
}
