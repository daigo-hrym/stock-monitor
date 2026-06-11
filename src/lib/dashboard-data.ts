import "server-only";

import {
  generateDynamicNotifications,
  type NotificationSeverity,
} from "@/domain/dynamic-notifications";
import { prisma } from "@/lib/prisma";
import { getWatchlistItems } from "@/lib/watchlist-data";

const severities: NotificationSeverity[] = [
  "high",
  "medium",
  "low",
  "info",
];

export async function getNotificationOverview() {
  const watchlistItems = await getWatchlistItems();
  const notifications = generateDynamicNotifications(watchlistItems);
  const counts = Object.fromEntries(
    severities.map((severity) => [
      severity,
      notifications.filter(
        (notification) => notification.severity === severity,
      ).length,
    ]),
  ) as Record<NotificationSeverity, number>;

  return { watchlistItems, notifications, counts };
}

export async function getDashboardData() {
  const [{ watchlistItems, notifications, counts }, recentCompanies, recentObservations] =
    await Promise.all([
      getNotificationOverview(),
      prisma.company.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 5,
        select: {
          id: true,
          ticker: true,
          name: true,
          exchange: true,
          industry: true,
          createdAt: true,
        },
      }),
      prisma.observationLog.findMany({
        orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
        take: 5,
        select: {
          id: true,
          observedAt: true,
          summary: true,
          company: {
            select: {
              id: true,
              ticker: true,
              name: true,
            },
          },
        },
      }),
    ]);

  return {
    watchlistItems,
    notifications,
    counts,
    thesisMissingCount: watchlistItems.filter((item) => !item.latestThesis)
      .length,
    observationMissingCount: watchlistItems.filter(
      (item) => item.latestThesis && !item.latestObservation,
    ).length,
    warningCompanyCount: watchlistItems.filter(
      (item) => item.gapStatus === "warning",
    ).length,
    recentCompanies,
    recentObservations,
  };
}
