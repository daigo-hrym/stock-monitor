import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { FormMessage } from "@/components/form-message";
import { PageHeader } from "@/components/page-header";
import type { NotificationSeverity } from "@/domain/dynamic-notifications";
import {
  generateNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/app/notifications/actions";
import {
  getPersistedNotifications,
  getUnreadNotificationOverview,
} from "@/lib/persisted-notifications";

export const metadata: Metadata = {
  title: "Notifications",
};

export const dynamic = "force-dynamic";

type NotificationsPageProps = {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
};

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

export default async function NotificationsPage({
  searchParams,
}: NotificationsPageProps) {
  const [notifications, overview, message] = await Promise.all([
    getPersistedNotifications(),
    getUnreadNotificationOverview(),
    searchParams,
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Notifications"
        description="WatchlistとGap Analysisから生成した確認事項を保存し、発生履歴と既読状態を管理します。"
      />

      <FormMessage error={message.error} success={message.success} />

      <div className="rounded-lg border border-cyan-200 bg-cyan-50/60 px-4 py-3 text-sm leading-6 text-cyan-950">
        通知は投資助言ではなく、確認観点の記録です。内容をCompany詳細と原資料で確認し、最終判断は人間が行います。
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Unread" value={overview.totalUnread} />
        <SummaryCard label="High" value={overview.counts.high} />
        <SummaryCard label="Medium" value={overview.counts.medium} />
        <SummaryCard label="Low" value={overview.counts.low} />
        <SummaryCard label="Info" value={overview.counts.info} />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-950">
            Generate notification history
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            現在のBUY / MONITOR銘柄を確認し、新しい通知候補だけを保存します。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={generateNotifications}>
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Generate notifications
            </button>
          </form>
          <form action={markAllNotificationsAsRead}>
            <button
              type="submit"
              disabled={overview.totalUnread === 0}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Mark all as read
            </button>
          </form>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-950">
          Notification history
        </h2>
        <span className="text-sm text-slate-500">
          {notifications.length}件
        </span>
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="保存された通知はありません"
          reason="Generate notificationsを実行すると、現在のWatchlist、Gap Analysis、設定不足、Observationの鮮度から通知候補を保存します。"
          actionLabel="Review watchlist"
          actionHref="/watchlist"
        />
      ) : (
        <section className="space-y-4">
          {notifications.map((notification) => {
            const style = severityStyles[notification.severityLabel];

            return (
              <article
                key={notification.id}
                className={`rounded-xl border p-5 shadow-sm transition ${
                  notification.isRead
                    ? "border-slate-200 bg-slate-50/70 opacity-75"
                    : style.cardClassName
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.isRead ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                      ) : null}
                      <p className="font-mono text-xs text-slate-500">
                        {notification.company.ticker} /{" "}
                        {notification.company.name}
                      </p>
                    </div>
                    <h3 className="mt-2 font-semibold text-slate-950">
                      {notification.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-xs font-semibold ${style.badgeClassName}`}
                    >
                      {notification.severityLabel}
                    </span>
                    <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-xs text-slate-600 ring-1 ring-slate-200">
                      {notification.sourceLabel}
                    </span>
                    <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-xs text-slate-600 ring-1 ring-slate-200">
                      {notification.type}
                    </span>
                    {notification.relatedStatus ? (
                      <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-xs text-slate-600 ring-1 ring-slate-200">
                        {notification.relatedStatus}
                      </span>
                    ) : null}
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-700">
                  {notification.message}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
                  <div className="text-xs text-slate-500">
                    <time>{formatNotificationDate(notification.createdAt)}</time>
                    <span className="ml-3">
                      {notification.isRead ? "read" : "unread"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!notification.isRead ? (
                      <form
                        action={markNotificationAsRead.bind(
                          null,
                          notification.id,
                        )}
                      >
                        <button
                          type="submit"
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                          Mark as read
                        </button>
                      </form>
                    ) : null}
                    <Link
                      href={`/companies/${notification.company.id}`}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                    >
                      Review company
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function formatNotificationDate(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}
