import type { Metadata } from "next";
import Link from "next/link";
import { DailyReviewControls } from "@/components/daily-review-controls";
import { FormMessage } from "@/components/form-message";
import { NotificationHistory } from "@/components/notification-history";
import { markNotificationAsRead } from "@/app/notifications/actions";
import { markAllDashboardNotificationsAsRead } from "@/app/dashboard/actions";
import { getDashboardData } from "@/lib/dashboard-data";
import { previewDailyReview } from "@/lib/review-run";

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
  const [data, message, preview] = await Promise.all([
    getDashboardData(),
    searchParams,
    loadDailyReviewPreview(),
  ]);
  return (
    <div className="space-y-8">
      <FormMessage error={message.error} success={message.success} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardSummaryCard
          label="BUY / MONITOR対象"
          href="/cards"
          destination="Gallery"
        >
          {data.watchlistItems.length}
        </DashboardSummaryCard>
        <DashboardSummaryCard
          label="確認優先度"
          href="/notifications"
          destination="Notifications"
        >
          <span className="text-red-700">High：{data.counts.high}件</span>
          <span className="text-amber-700">
            Medium：{data.counts.medium}件
          </span>
        </DashboardSummaryCard>
      </section>

      <section>
        <DailyReviewControls
          runCount={data.recentReviewRuns.length}
          previewResult={preview.result}
          previewError={preview.error}
        />
      </section>

      <NotificationHistory
        notifications={data.notifications}
        overview={{
          counts: data.counts,
          totalUnread: data.totalUnread,
          urgentUnread: data.urgentUnread,
        }}
        markAllAction={markAllDashboardNotificationsAsRead}
        markOneAction={markNotificationAsRead}
      />
    </div>
  );
}

function DashboardSummaryCard({
  label,
  href,
  destination,
  children,
}: {
  label: string;
  href: string;
  destination: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow"
    >
      <p className="text-sm font-medium text-slate-600">{label}</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-2xl font-semibold text-slate-950">
        {children}
      </div>
      <p className="mt-3 text-xs font-medium text-cyan-700">
        {destination}へ
      </p>
    </Link>
  );
}

async function loadDailyReviewPreview() {
  try {
    return {
      result: await previewDailyReview(),
      error: null,
    };
  } catch {
    return {
      result: null,
      error:
        "Daily Reviewの予定を取得できませんでした。Watchlistとデータベース状態を確認してください。",
    };
  }
}
