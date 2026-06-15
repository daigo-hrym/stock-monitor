import "server-only";

import {
  NotificationSeverity as PrismaNotificationSeverity,
  NotificationSource as PrismaNotificationSource,
} from "@/generated/prisma/enums";
import {
  generateDynamicNotifications,
  type DynamicNotification,
  type NotificationSeverity,
  type NotificationSource,
} from "@/domain/dynamic-notifications";
import { prisma } from "@/lib/prisma";
import {
  getWatchlistItems,
  type WatchlistItem,
} from "@/lib/watchlist-data";

export const notificationSeverities: NotificationSeverity[] = [
  "high",
  "medium",
  "low",
  "info",
];

const severityOrder: Record<NotificationSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
  info: 3,
};

const severityToPrisma: Record<
  NotificationSeverity,
  PrismaNotificationSeverity
> = {
  high: PrismaNotificationSeverity.HIGH,
  medium: PrismaNotificationSeverity.MEDIUM,
  low: PrismaNotificationSeverity.LOW,
  info: PrismaNotificationSeverity.INFO,
};

const sourceToPrisma: Record<NotificationSource, PrismaNotificationSource> = {
  dynamic_gap: PrismaNotificationSource.DYNAMIC_GAP,
  missing_setup: PrismaNotificationSource.MISSING_SETUP,
  stale_observation: PrismaNotificationSource.STALE_OBSERVATION,
  manual: PrismaNotificationSource.MANUAL,
};

const prismaToSeverity: Record<
  PrismaNotificationSeverity,
  NotificationSeverity
> = {
  HIGH: "high",
  MEDIUM: "medium",
  LOW: "low",
  INFO: "info",
};

export async function persistCurrentNotifications() {
  const watchlistItems = await getWatchlistItems();
  return persistNotificationsForWatchlistItems(watchlistItems);
}

export async function persistNotificationsForWatchlistItems(
  watchlistItems: WatchlistItem[],
) {
  const plan = await planNotificationsForWatchlistItems(watchlistItems);

  if (plan.missing.length > 0) {
    await prisma.$transaction(
      plan.missing.map((notification) =>
        prisma.notification.create({
          data: {
            companyId: notification.company.id,
            investmentThesisId: notification.investmentThesisId,
            type: notification.type,
            severity: severityToPrisma[notification.severity],
            title: notification.title,
            message: notification.message,
            source: sourceToPrisma[notification.source],
            relatedStatus: notification.relatedStatus,
          },
        }),
      ),
    );
  }

  return {
    createdCount: plan.missing.length,
    skippedCount: plan.skipped.length,
    planned: plan.missing,
    skipped: plan.skipped,
  };
}

export async function previewNotificationsForWatchlistItems(
  watchlistItems: WatchlistItem[],
) {
  const plan = await planNotificationsForWatchlistItems(watchlistItems);

  return {
    createdCount: plan.missing.length,
    skippedCount: plan.skipped.length,
    planned: plan.missing,
    skipped: plan.skipped,
  };
}

async function planNotificationsForWatchlistItems(
  watchlistItems: WatchlistItem[],
) {
  const candidates = generateDynamicNotifications(watchlistItems);

  if (candidates.length === 0) {
    return {
      missing: [] as DynamicNotification[],
      skipped: [] as DynamicNotification[],
    };
  }

  const companyIds = [...new Set(candidates.map((item) => item.company.id))];
  const existing = await prisma.notification.findMany({
    where: { companyId: { in: companyIds } },
    select: {
      companyId: true,
      type: true,
      severity: true,
      title: true,
    },
  });
  const existingKeys = new Set(
    existing.map((item) =>
      buildNotificationKey(
        item.companyId,
        item.type,
        prismaToSeverity[item.severity],
        item.title,
      ),
    ),
  );
  const missing = candidates.filter(
    (item) =>
      !existingKeys.has(
        buildNotificationKey(
          item.company.id,
          item.type,
          item.severity,
          item.title,
        ),
      ),
  );
  const missingKeys = new Set(missing.map((item) => item.id));
  return {
    missing,
    skipped: candidates.filter((item) => !missingKeys.has(item.id)),
  };
}

export async function getPersistedNotifications() {
  const notifications = await prisma.notification.findMany({
    where: { isRead: false },
    include: {
      company: {
        select: {
          id: true,
          ticker: true,
          name: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return notifications
    .map((notification) => ({
      ...notification,
      severityLabel: prismaToSeverity[notification.severity],
      sourceLabel: notification.source.toLowerCase(),
    }))
    .sort(
      (left, right) =>
        severityOrder[left.severityLabel] -
          severityOrder[right.severityLabel] ||
        right.createdAt.getTime() - left.createdAt.getTime(),
    );
}

export async function getUnreadNotificationOverview() {
  const unread = await prisma.notification.findMany({
    where: { isRead: false },
    select: { severity: true },
  });
  const counts = Object.fromEntries(
    notificationSeverities.map((severity) => [severity, 0]),
  ) as Record<NotificationSeverity, number>;

  for (const notification of unread) {
    counts[prismaToSeverity[notification.severity]] += 1;
  }

  return {
    counts,
    totalUnread: unread.length,
    urgentUnread: counts.high + counts.medium,
  };
}

export type PersistedNotificationItem = Awaited<
  ReturnType<typeof getPersistedNotifications>
>[number];

export type UnreadNotificationOverview = Awaited<
  ReturnType<typeof getUnreadNotificationOverview>
>;

function buildNotificationKey(
  companyId: string,
  type: string,
  severity: NotificationSeverity,
  title: string,
) {
  return `${companyId}\u0000${type}\u0000${severity}\u0000${title}`;
}
