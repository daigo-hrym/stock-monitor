import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { FormMessage } from "@/components/form-message";
import { NextActionSummary } from "@/components/next-action-summary";
import { PageHeader } from "@/components/page-header";
import { executeDailyReview } from "@/app/dashboard/actions";
import type { ReviewRunStatus } from "@/generated/prisma/enums";
import { formatPeriodEndDate } from "@/lib/financial-snapshot";
import { getDashboardData } from "@/lib/dashboard-data";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const [data, message] = await Promise.all([
    getDashboardData(),
    searchParams,
  ]);
  const summaries = [
    {
      label: "Watchlist",
      value: data.watchlistItems.length,
      note: "BUY / MONITOR対象",
      href: "/watchlist",
    },
    {
      label: "Unread notifications",
      value: data.totalUnread,
      note: "保存済み通知の未読件数",
      href: "/notifications",
    },
    {
      label: "High unread",
      value: data.counts.high,
      note: "優先確認が必要",
      href: "/notifications",
    },
    {
      label: "Medium unread",
      value: data.counts.medium,
      note: "継続確認が必要",
      href: "/notifications",
    },
    {
      label: "Thesis not set",
      value: data.thesisMissingCount,
      note: "仮説登録が必要",
      href: "/watchlist",
    },
    {
      label: "Observation not set",
      value: data.observationMissingCount,
      note: "経過観察が必要",
      href: "/watchlist",
    },
    {
      label: "Warning companies",
      value: data.warningCompanyCount,
      note: "Gap Analysis warning",
      href: "/notifications",
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Today’s Review"
        description="監視対象の変化、不足している記録、最近追加された企業と観察ログを確認します。Mock分析は確認観点を提示し、最終判断は人間が行います。"
      />

      <FormMessage error={message.error} success={message.success} />

      <section className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700 uppercase">
              Local review workflow
            </p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">
              Run Daily Review
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              BUY / MONITORのWatchlist企業について、新しい通知候補を保存し、
              現在のCompany Card ScoreとGap Statusを履歴へ記録します。
              OpenAI APIは呼び出しません。
            </p>
          </div>
          <form action={executeDailyReview}>
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Run Daily Review
            </button>
          </form>
        </div>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
          Daily Reviewが生成する通知や履歴は確認観点の整理であり、投資助言ではありません。
          最終判断はユーザーが行います。
        </p>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Recent Review Runs
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Daily Reviewの実行結果と、今日確認すべき項目の準備状況です。
            </p>
          </div>
          <span className="text-sm text-slate-500">
            {data.recentReviewRuns.length} runs
          </span>
        </div>
        {data.recentReviewRuns.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Review Run履歴はありません"
              reason="Run Daily Reviewを実行すると、対象Company数と生成・記録件数がここに保存されます。"
              actionLabel="Review watchlist"
              actionHref="/watchlist"
              compact
            />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {data.recentReviewRuns.map((run) => (
              <article
                key={run.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">
                      {run.runType.toLowerCase()}
                    </span>
                    <ReviewRunStatusBadge status={run.status} />
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    <p>Started: {formatReviewRunDate(run.startedAt)}</p>
                    <p className="mt-1">
                      Completed:{" "}
                      {run.completedAt
                        ? formatReviewRunDate(run.completedAt)
                        : "Not completed"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <ReviewRunMetric
                    label="Companies"
                    value={run.targetCompanyCount}
                  />
                  <ReviewRunMetric
                    label="Notifications"
                    value={run.generatedNotifications}
                  />
                  <ReviewRunMetric
                    label="Scores"
                    value={run.recordedScores}
                  />
                  <ReviewRunMetric
                    label="Gap Statuses"
                    value={run.recordedGapStatuses}
                  />
                  <ReviewRunMetric
                    label="AI Memos"
                    value={run.generatedResearchMemos}
                  />
                </div>
                {run.summary ? (
                  <p className="mt-4 text-sm leading-6 text-slate-700">
                    {run.summary}
                  </p>
                ) : null}
                {run.errorMessage ? (
                  <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-700">
                    {run.errorMessage}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaries.map((summary) => (
          <Link
            key={summary.label}
            href={summary.href}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow"
          >
            <p className="text-sm font-medium text-slate-600">
              {summary.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-slate-950">
              {summary.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{summary.note}</p>
          </Link>
        ))}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Next Actions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              登録不足、観察の停滞、Gap warningを優先順に表示します。
            </p>
          </div>
          <span className="text-sm text-slate-500">
            {data.nextActions.length}件
          </span>
        </div>
        {data.nextActions.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Review対象のCompanyがありません"
              reason="Next Actionを生成するには、最初に分析対象のCompanyを登録します。"
              actionLabel="Add your first company"
              actionHref="/companies?add=company"
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {data.nextActions.map((item) => (
              <article
                key={item.company.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <Link
                  href={`/companies/${item.company.id}`}
                  className="font-mono text-xs text-slate-500 hover:text-cyan-700 hover:underline"
                >
                  {item.company.ticker} · {item.company.name}
                </Link>
                <div className="mt-3">
                  <NextActionSummary
                    nextAction={item.nextAction}
                    staleness={item.staleness}
                    compact
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Recent Analysis History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Companies with recently recorded Score or Gap Status history.
            </p>
          </div>
          <span className="text-sm text-slate-500">
            {data.recentAnalysisHistories.length} companies
          </span>
        </div>
        {data.recentAnalysisHistories.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No analysis history yet"
              reason="Record a current score or gap status from a Company detail page to start tracking changes."
              actionLabel="Review companies"
              actionHref="/companies"
              compact
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {data.recentAnalysisHistories.map((history) => (
              <Link
                key={history.id}
                href={history.href}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {history.company.ticker} · {history.company.name}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {history.type} History
                    </p>
                  </div>
                  <time className="text-xs text-slate-500">
                    {formatPeriodEndDate(history.createdAt)}
                  </time>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                  {history.summary}
                </p>
              </Link>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">
          History is an observation record, not investment advice. Final
          decisions remain with the user.
        </p>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-950">
              Recent Companies
            </h2>
            <Link
              href="/companies"
              className="text-sm font-medium text-cyan-700 hover:underline"
            >
              Companiesへ
            </Link>
          </div>
          {data.recentCompanies.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="最近のCompanyはありません"
                reason="Companyを登録すると、追加した企業がここに表示されます。"
                actionLabel="Add your first company"
                actionHref="/companies?add=company"
                compact
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {data.recentCompanies.map((company) => (
                <Link
                  key={company.id}
                  href={`/companies/${company.id}`}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
                >
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {company.ticker} · {company.exchange}
                    </p>
                    <p className="mt-1 font-semibold text-slate-950">
                      {company.name}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {company.industry || "No data"}
                    </p>
                  </div>
                  <time className="shrink-0 text-xs text-slate-500">
                    {formatPeriodEndDate(company.createdAt)}
                  </time>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-950">
            Recent Observation Logs
          </h2>
          {data.recentObservations.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="最近のObservation Logはありません"
                reason="Observation LogはInvestment Thesisに対する現在状況の記録です。Company詳細から追加できます。"
                actionLabel="Review companies"
                actionHref="/companies"
                compact
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {data.recentObservations.map((observation) => (
                <Link
                  key={observation.id}
                  href={`/companies/${observation.company.id}#observation`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-mono text-xs text-slate-500">
                      {observation.company.ticker} · {observation.company.name}
                    </p>
                    <time className="shrink-0 text-xs text-slate-500">
                      {formatPeriodEndDate(observation.observedAt)}
                    </time>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-700">
                    {observation.summary}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ReviewRunStatusBadge({ status }: { status: ReviewRunStatus }) {
  const styles: Record<ReviewRunStatus, string> = {
    SUCCESS: "bg-emerald-100 text-emerald-800",
    PARTIAL: "bg-amber-100 text-amber-800",
    FAILED: "bg-red-100 text-red-800",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status.toLowerCase()}
    </span>
  );
}

function ReviewRunMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function formatReviewRunDate(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}
