import "server-only";

import { cache } from "react";
import { DecisionType } from "@/generated/prisma/enums";
import { decimalToNumber } from "@/domain/financial-analysis";
import {
  analyzeThesisGap,
  summarizeThesisGapStatus,
} from "@/domain/thesis-gap-analysis";
import { buildCompanyNextAction } from "@/domain/next-action";
import { prisma } from "@/lib/prisma";

export const getWatchlistItems = cache(async function getWatchlistItems() {
  const companies = await prisma.company.findMany({
    include: {
      investmentDecisions: {
        include: {
          investmentThesis: {
            include: {
              observationLogs: {
                orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
              },
            },
          },
        },
        orderBy: [{ decisionDate: "desc" }, { createdAt: "desc" }],
      },
      financialSnapshots: {
        orderBy: [
          { periodEndDate: "desc" },
          { fiscalYear: "desc" },
          { fiscalPeriod: "desc" },
        ],
        take: 2,
      },
    },
    orderBy: [{ name: "asc" }, { ticker: "asc" }],
  });

  return companies.flatMap((company) => {
    const latestDecision = company.investmentDecisions[0];

    if (
      !latestDecision ||
      (latestDecision.decision !== DecisionType.BUY &&
        latestDecision.decision !== DecisionType.MONITOR)
    ) {
      return [];
    }

    const latestThesis = latestDecision.investmentThesis;
    const latestObservation = latestThesis?.observationLogs[0] ?? null;
    const gapAnalysisResults = analyzeThesisGap({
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

    const gapStatus = summarizeThesisGapStatus(gapAnalysisResults);
    const actionState = buildCompanyNextAction({
      companyId: company.id,
      snapshotCount: company.financialSnapshots.length,
      latestDecision,
      hasThesis: Boolean(latestThesis),
      latestObservationAt: latestObservation?.observedAt ?? null,
      gapStatus,
    });

    return [
      {
        company,
        latestDecision,
        latestThesis,
        latestObservation,
        gapAnalysisResults,
        gapStatus,
        ...actionState,
        priceChange: calculatePriceChange(
          latestDecision.decisionPrice,
          latestObservation?.currentPrice,
        ),
      },
    ];
  });
});

function calculatePriceChange(
  decisionPrice: { toString(): string } | null,
  currentPrice: { toString(): string } | null | undefined,
) {
  const decision = decimalToNumber(decisionPrice);
  const current = decimalToNumber(currentPrice);

  if (decision === null || decision === 0 || current === null) {
    return null;
  }

  return ((current - decision) / Math.abs(decision)) * 100;
}

export type WatchlistItem = Awaited<
  ReturnType<typeof getWatchlistItems>
>[number];
