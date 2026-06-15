import "server-only";

import {
  getPersistedNotifications,
  getUnreadNotificationOverview,
} from "@/lib/persisted-notifications";
import { prisma } from "@/lib/prisma";
import { getWatchlistItems } from "@/lib/watchlist-data";

export async function getNotificationOverview() {
  return getUnreadNotificationOverview();
}

export async function getDashboardData() {
  const [
    notificationOverview,
    notifications,
    watchlistItems,
    recentReviewRuns,
  ] = await Promise.all([
    getNotificationOverview(),
    getPersistedNotifications(),
    getWatchlistItems(),
    prisma.reviewRun.findMany({
      orderBy: [{ startedAt: "desc" }, { createdAt: "desc" }],
      take: 10,
    }),
  ]);
  return {
    watchlistItems,
    notifications,
    counts: notificationOverview.counts,
    totalUnread: notificationOverview.totalUnread,
    urgentUnread: notificationOverview.urgentUnread,
    recentReviewRuns,
  };
}
