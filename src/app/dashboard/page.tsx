import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { NextActionSummary } from "@/components/next-action-summary";
import { PageHeader } from "@/components/page-header";
import { formatPeriodEndDate } from "@/lib/financial-snapshot";
import { getDashboardData } from "@/lib/dashboard-data";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const data = await getDashboardData();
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
