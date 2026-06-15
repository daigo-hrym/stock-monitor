import Link from "next/link";
import type { NotificationSeverity } from "@/domain/dynamic-notifications";
import type {
  PersistedNotificationItem,
  UnreadNotificationOverview,
} from "@/lib/persisted-notifications";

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

export function NotificationHistory({
  notifications,
  overview,
  markAllAction,
  markOneAction,
}: {
  notifications: PersistedNotificationItem[];
  overview: UnreadNotificationOverview;
  markAllAction: () => Promise<void>;
  markOneAction: (notificationId: string) => Promise<void>;
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-950">
            Notification history
          </h2>
          <span className="text-sm text-slate-500">
            {notifications.length}件
          </span>
        </div>
        <form action={markAllAction}>
          <button
            type="submit"
            disabled={overview.totalUnread === 0}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Mark all as read
          </button>
        </form>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6">
          <p className="font-semibold text-slate-950">
            未読通知はありません
          </p>
          <p className="mt-2 text-sm text-slate-600">
            新しい確認事項が生成されるまで表示対象なし
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => {
            const style = severityStyles[notification.severityLabel];

            return (
              <article
                key={notification.id}
                className={`rounded-xl border p-5 shadow-sm transition ${style.cardClassName}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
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
                    <span className="ml-3">unread</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <form action={markOneAction.bind(null, notification.id)}>
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        Mark as read
                      </button>
                    </form>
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
        </div>
      )}
    </section>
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
