import "server-only";

import { buildCompanyNextAction } from "@/domain/next-action";
import {
  analyzeThesisGap,
  summarizeThesisGapStatus,
} from "@/domain/thesis-gap-analysis";
import { getUnreadNotificationOverview } from "@/lib/persisted-notifications";
import { prisma } from "@/lib/prisma";
import { getWatchlistItems } from "@/lib/watchlist-data";

export async function getNotificationOverview() {
  return getUnreadNotificationOverview();
}

export async function getDashboardData() {
  const [
    notificationOverview,
    watchlistItems,
    recentCompanies,
    recentObservations,
    actionCompanies,
  ] = await Promise.all([
    getNotificationOverview(),
    getWatchlistItems(),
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
    prisma.company.findMany({
      include: {
        financialSnapshots: {
          orderBy: [{ periodEndDate: "desc" }],
          take: 2,
        },
        investmentDecisions: {
          include: {
            investmentThesis: {
              include: {
                observationLogs: {
                  orderBy: [
                    { observedAt: "desc" },
                    { createdAt: "desc" },
                  ],
                  take: 1,
                  },
              },
            },
          },
          orderBy: [{ decisionDate: "desc" }, { createdAt: "desc" }],
          take: 1,
        },
      },
      orderBy: [{ name: "asc" }, { ticker: "asc" }],
    }),
  ]);
  const nextActions = actionCompanies
    .map((company) => {
      const latestDecision = company.investmentDecisions[0] ?? null;
      const latestThesis = latestDecision?.investmentThesis ?? null;
      const latestObservation = latestThesis?.observationLogs[0] ?? null;
      const gapAnalysis = analyzeThesisGap({
        snapshots: [...company.financialSnapshots].reverse(),
        thesis: latestThesis
          ? {
              ...latestThesis,
              investmentDecision: {
                decisionPrice: latestDecision.decisionPrice,
              },
            }
          : null,
        observation: latestObservation,
      });
      const actionState = buildCompanyNextAction({
        companyId: company.id,
        snapshotCount: company.financialSnapshots.length,
        latestDecision,
        hasThesis: Boolean(latestThesis),
        latestObservationAt: latestObservation?.observedAt ?? null,
        gapStatus: summarizeThesisGapStatus(gapAnalysis),
      });

      return {
        company: {
          id: company.id,
          ticker: company.ticker,
          name: company.name,
        },
        ...actionState,
      };
    })
    .sort(
      (left, right) =>
        actionPriority[left.nextAction.priority] -
          actionPriority[right.nextAction.priority] ||
        left.company.name.localeCompare(right.company.name, "ja"),
    );

  return {
    watchlistItems,
    counts: notificationOverview.counts,
    totalUnread: notificationOverview.totalUnread,
    urgentUnread: notificationOverview.urgentUnread,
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
    nextActions,
  };
}

const actionPriority = {
  high: 0,
  medium: 1,
  normal: 2,
} as const;
