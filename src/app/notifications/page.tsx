import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import {
  generateDynamicNotifications,
  type NotificationSeverity,
} from "@/domain/dynamic-notifications";
import { getWatchlistItems } from "@/lib/watchlist-data";

export const metadata: Metadata = {
  title: "Notifications",
};

export const dynamic = "force-dynamic";

const severityStyles: Record<
  NotificationSeverity,
  { badgeClassName: string; cardClassName: string }
> = {
  high: {
    badgeClassName: "bg-red-100 text-red-800",
    cardClassName: "border-red-200 bg-red-50/40",
  },
  medium: {
    badgeClassName: "bg-amber-100 text-amber-800",
    cardClassName: "border-amber-200 bg-amber-50/40",
  },
  low: {
    badgeClassName: "bg-cyan-100 text-cyan-800",
    cardClassName: "border-cyan-200 bg-cyan-50/40",
  },
  info: {
    badgeClassName: "bg-slate-100 text-slate-600",
    cardClassName: "border-slate-200 bg-white",
  },
};

export default async function NotificationsPage() {
  const watchlistItems = await getWatchlistItems();
  const notifications = generateDynamicNotifications(watchlistItems);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Notifications"
        description="Watchlist銘柄について、仮説とのギャップや不足データなど、人間による確認が必要な項目を表示します。"
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          通知は現在のDBから動的生成しており、まだ永続化していません。
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          Mock分析は確認観点を提示するだけです。最終投資判断は人間が行います。
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-950">
          Review required
        </h2>
        <span className="text-sm text-slate-500">
          {notifications.length}件
        </span>
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No alerts. Continue monitoring."
          reason="現在のWatchlistにはwarning、watch、または不足データに関する通知がありません。"
          actionLabel="Review watchlist"
          actionHref="/watchlist"
        />
      ) : (
        <section className="space-y-4">
          {notifications.map((notification) => {
            const style = severityStyles[notification.severity];

            return (
              <article
                key={notification.id}
                className={`rounded-xl border p-5 shadow-sm ${style.cardClassName}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {notification.company.ticker} ·{" "}
                      {notification.company.name}
                    </p>
                    <h3 className="mt-1 font-semibold text-slate-950">
                      {notification.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-xs font-semibold ${style.badgeClassName}`}
                    >
                      {notification.severity}
                    </span>
                    <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-xs text-slate-600 ring-1 ring-slate-200">
                      {notification.relatedStatus}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-700">
                  {notification.message}
                </p>

                <Link
                  href={`/companies/${notification.company.id}`}
                  className="mt-5 inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Company詳細で確認
                </Link>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
