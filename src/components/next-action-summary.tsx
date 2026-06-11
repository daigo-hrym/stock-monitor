import Link from "next/link";
import type {
  NextAction,
  ObservationStaleness,
} from "@/domain/next-action";
import { formatPeriodEndDate } from "@/lib/financial-snapshot";

type NextActionSummaryProps = {
  nextAction: NextAction;
  staleness: ObservationStaleness;
  compact?: boolean;
};

const priorityStyles: Record<NextAction["priority"], string> = {
  high: "border-red-200 bg-red-50 text-red-900",
  medium: "border-amber-200 bg-amber-50 text-amber-900",
  normal: "border-slate-200 bg-slate-50 text-slate-800",
};

export function NextActionSummary({
  nextAction,
  staleness,
  compact = false,
}: NextActionSummaryProps) {
  return (
    <div
      className={`rounded-xl border ${priorityStyles[nextAction.priority]} ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs opacity-70">Next Action</p>
          <Link
            href={nextAction.href}
            className="mt-1 inline-flex font-semibold hover:underline"
          >
            {nextAction.label}
          </Link>
        </div>
        <div className="text-right">
          <p className="font-mono text-xs opacity-70">Last observed</p>
          <p className="mt-1 text-sm font-medium">
            {staleness.observedAt
              ? formatPeriodEndDate(staleness.observedAt)
              : "Not observed yet"}
          </p>
          {staleness.observedAt ? (
            <p
              className={`mt-1 text-xs ${
                staleness.isStale ? "font-semibold text-red-700" : "opacity-70"
              }`}
            >
              {staleness.label}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
