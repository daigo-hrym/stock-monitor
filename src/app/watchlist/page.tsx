import type { Metadata } from "next";
import Link from "next/link";
import { DecisionType } from "@/generated/prisma/enums";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { NextActionSummary } from "@/components/next-action-summary";
import type { ThesisGapAnalysisStatus } from "@/domain/thesis-gap-analysis";
import {
  formatDecimal,
  formatPeriodEndDate,
} from "@/lib/financial-snapshot";
import { getWatchlistItems } from "@/lib/watchlist-data";

export const metadata: Metadata = {
  title: "Watchlist",
};

export const dynamic = "force-dynamic";

const statusStyles: Record<ThesisGapAnalysisStatus, string> = {
  on_track: "bg-emerald-100 text-emerald-800",
  watch: "bg-cyan-100 text-cyan-800",
  warning: "bg-amber-100 text-amber-800",
  insufficient_data: "bg-slate-100 text-slate-500",
};

const decisionStyles: Record<DecisionType, string> = {
  BUY: "bg-emerald-100 text-emerald-800",
  MONITOR: "bg-cyan-100 text-cyan-800",
  PASS: "bg-slate-200 text-slate-700",
  EXIT: "bg-amber-100 text-amber-800",
};

export default async function WatchlistPage() {
  const watchlistItems = await getWatchlistItems();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Watchlist"
        description="最新判断がBUYまたはMONITORの銘柄について、現在の仮説・観察状況・Gap Analysisを一覧で確認します。"
      />

      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
        Mock分析は確認観点を提示するだけです。投資判断の変更は人間が行います。
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-950">Companies</h2>
        <span className="text-sm text-slate-500">
          {watchlistItems.length}件
        </span>
      </div>

      {watchlistItems.length === 0 ? (
        <EmptyState
          title="Watchlistは空です"
          reason="Watchlistには、最新のInvestment DecisionがBUYまたはMONITORのCompanyが表示されます。"
          actionLabel="Register BUY or MONITOR decision"
          actionHref="/companies"
        />
      ) : (
        <section className="grid gap-5 xl:grid-cols-2">
          {watchlistItems.map(
            ({
              company,
              latestDecision,
              latestThesis,
              latestObservation,
              gapStatus,
              priceChange,
              nextAction,
              staleness,
            }) => (
              <article
                key={company.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {company.ticker} · {company.exchange}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold text-slate-950">
                      {company.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {company.industry || "No data"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${decisionStyles[latestDecision.decision]}`}
                    >
                      {latestDecision.decision}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-xs font-medium ${statusStyles[gapStatus]}`}
                    >
                      {gapStatus}
                    </span>
                  </div>
                </div>

                <dl className="mt-6 grid gap-x-6 gap-y-5 text-sm sm:grid-cols-2">
                  <DataItem
                    label="decisionDate"
                    value={formatPeriodEndDate(latestDecision.decisionDate)}
                  />
                  <DataItem
                    label="decisionPrice"
                    value={withCurrency(
                      formatDecimal(latestDecision.decisionPrice),
                      latestDecision.decisionPrice
                        ? latestDecision.currency
                        : null,
                    )}
                  />
                  <DataItem
                    label="investmentThesis"
                    value={latestThesis ? "Set" : "Not set"}
                  />
                  <DataItem
                    label="observationLog"
                    value={latestObservation ? "Set" : "Not set"}
                  />
                  <DataItem
                    label="currentPrice"
                    value={withCurrency(
                      formatDecimal(latestObservation?.currentPrice),
                      latestObservation?.currentPrice
                        ? company.currency
                        : null,
                    )}
                  />
                  <DataItem
                    label="priceChange"
                    value={
                      priceChange === null
                        ? "No data"
                        : `${formatSigned(priceChange)}%`
                    }
                  />
                </dl>

                <div className="mt-5">
                  <NextActionSummary
                    nextAction={nextAction}
                    staleness={staleness}
                    compact
                  />
                </div>

                {latestObservation ? (
                  <div className="mt-5 rounded-lg bg-slate-50 p-4">
                    <p className="font-mono text-xs text-slate-500">
                      latestObservation ·{" "}
                      {formatPeriodEndDate(latestObservation.observedAt)}
                    </p>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-700">
                      {latestObservation.summary}
                    </p>
                  </div>
                ) : null}

                <Link
                  href={`/companies/${company.id}`}
                  className="mt-6 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Company詳細へ
                </Link>
              </article>
            ),
          )}
        </section>
      )}
    </div>
  );
}

function DataItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function formatSigned(value: number) {
  const formatted = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 2,
  }).format(value);

  return value > 0 ? `+${formatted}` : formatted;
}

function withCurrency(value: string, currency: string | null) {
  return currency ? `${value} ${currency}` : value;
}
