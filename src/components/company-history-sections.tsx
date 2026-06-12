import type {
  CompanyScoreHistory,
  GapStatusHistory,
} from "@/generated/prisma/client";
import { GapHistoryStatus } from "@/generated/prisma/enums";
import {
  recordCurrentCompanyScore,
  recordCurrentGapStatus,
} from "@/app/companies/[companyId]/actions";
import { formatPeriodEndDate } from "@/lib/financial-snapshot";

const scoreFields = [
  ["growth", "Growth"],
  ["profitability", "Profitability"],
  ["cashPower", "Cash Power"],
  ["safety", "Safety"],
  ["shareholderReturn", "Shareholder Return"],
  ["valuation", "Valuation"],
  ["quality", "Quality"],
  ["momentum", "Momentum"],
] as const;

export function ScoreHistorySection({
  companyId,
  histories,
}: {
  companyId: string;
  histories: CompanyScoreHistory[];
}) {
  const action = recordCurrentCompanyScore.bind(null, companyId);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            Score History
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Record the current Company Card scores and review changes over time.
          </p>
        </div>
        <form action={action}>
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Record current score
          </button>
        </form>
      </div>

      <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
        Score history is an observation record for visualization and learning,
        not investment advice. Final decisions remain with the user.
      </p>

      {histories.length === 0 ? (
        <p className="mt-5 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-600">
          No score history yet. Record the current score to create a baseline.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-max text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <th className="px-3 py-3">Recorded</th>
                <th className="px-3 py-3">Snapshot</th>
                {scoreFields.map(([, label]) => (
                  <th key={label} className="px-3 py-3 text-right">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {histories.map((history, index) => {
                const previous = histories[index + 1] ?? null;

                return (
                  <tr key={history.id} className="border-b border-slate-100">
                    <td className="whitespace-nowrap px-3 py-4 font-medium text-slate-900">
                      {formatPeriodEndDate(history.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-slate-600">
                      {history.snapshotFiscalYear === null
                        ? "Not set"
                        : `${history.snapshotFiscalYear} ${history.snapshotFiscalPeriod ?? ""}`}
                    </td>
                    {scoreFields.map(([key]) => (
                      <td
                        key={key}
                        className="whitespace-nowrap px-3 py-4 text-right"
                      >
                        <span className="font-semibold text-slate-950">
                          {history[key]}
                        </span>
                        <span
                          className={`ml-2 text-xs ${getDeltaTone(
                            previous ? history[key] - previous[key] : null,
                          )}`}
                        >
                          {formatDelta(
                            previous ? history[key] - previous[key] : null,
                          )}
                        </span>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {histories[0]?.reasonSummary ? (
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Latest reason: {histories[0].reasonSummary}
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}

export function GapStatusHistorySection({
  companyId,
  histories,
}: {
  companyId: string;
  histories: GapStatusHistory[];
}) {
  const action = recordCurrentGapStatus.bind(null, companyId);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            Gap Status History
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Preserve the current rule-based gap status and its main review
            reasons.
          </p>
        </div>
        <form action={action}>
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Record current gap status
          </button>
        </form>
      </div>

      <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
        Gap status history records review signals only. It does not make an
        investment decision.
      </p>

      {histories.length === 0 ? (
        <p className="mt-5 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-600">
          No gap status history yet. Record the current status to start
          tracking changes.
        </p>
      ) : (
        <ol className="mt-5 space-y-4">
          {histories.map((history) => (
            <li
              key={history.id}
              className="rounded-lg border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {history.previousStatus ? (
                    <>
                      <StatusPill status={history.previousStatus} />
                      <span className="text-slate-400">→</span>
                    </>
                  ) : null}
                  <StatusPill status={history.currentStatus} />
                </div>
                <time className="text-xs text-slate-500">
                  {formatPeriodEndDate(history.createdAt)}
                </time>
              </div>
              <p className="mt-3 font-medium text-slate-900">
                {history.summary}
              </p>
              <ul className="mt-2 space-y-1 text-sm leading-6 text-slate-600">
                {history.keyReasons.split("\n").map((reason) => (
                  <li key={reason}>• {reason}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function StatusPill({ status }: { status: GapHistoryStatus }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone[status]}`}
    >
      {status.toLowerCase().replaceAll("_", " ")}
    </span>
  );
}

function formatDelta(delta: number | null) {
  if (delta === null) {
    return "—";
  }

  return delta > 0 ? `+${delta}` : String(delta);
}

function getDeltaTone(delta: number | null) {
  if (delta === null || delta === 0) {
    return "text-slate-400";
  }

  return delta > 0 ? "text-emerald-700" : "text-rose-700";
}

const statusTone: Record<GapHistoryStatus, string> = {
  ON_TRACK: "bg-emerald-100 text-emerald-800",
  WATCH: "bg-amber-100 text-amber-800",
  WARNING: "bg-rose-100 text-rose-800",
  INSUFFICIENT_DATA: "bg-slate-100 text-slate-700",
};
