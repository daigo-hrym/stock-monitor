import type { Metadata } from "next";
import { FormMessage } from "@/components/form-message";
import { NotificationHistory } from "@/components/notification-history";
import {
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
      <FormMessage error={message.error} success={message.success} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Unread" value={overview.totalUnread} />
        <SummaryCard label="High" value={overview.counts.high} />
        <SummaryCard label="Medium" value={overview.counts.medium} />
        <SummaryCard label="Low" value={overview.counts.low} />
        <SummaryCard label="Info" value={overview.counts.info} />
      </section>

      <NotificationHistory
        notifications={notifications}
        overview={overview}
        markAllAction={markAllNotificationsAsRead}
        markOneAction={markNotificationAsRead}
      />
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
