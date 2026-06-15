import "server-only";

import { DecisionType } from "@/generated/prisma/enums";
import { buildCompanyCard } from "@/domain/company-card";
import {
  analyzeFinancialSnapshots,
  decimalToNumber,
} from "@/domain/financial-analysis";
import { analyzeThesisGap } from "@/domain/thesis-gap-analysis";
import { prisma } from "@/lib/prisma";

export async function getCompanyCardGalleryItems() {
  const companies = await prisma.company.findMany({
    include: {
      financialSnapshots: {
        orderBy: [
          { periodEndDate: "asc" },
          { fiscalYear: "asc" },
          { fiscalPeriod: "asc" },
        ],
      },
      investmentDecisions: {
        orderBy: [{ decisionDate: "desc" }, { createdAt: "desc" }],
        take: 1,
      },
      investmentTheses: {
        include: {
          investmentDecision: {
            select: {
              decisionPrice: true,
            },
          },
          observationLogs: {
            orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
            take: 1,
          },
        },
        orderBy: [{ createdAt: "desc" }],
        take: 1,
      },
    },
    orderBy: [{ name: "asc" }, { ticker: "asc" }],
  });

  return companies.map((company) => {
    const latestDecision = company.investmentDecisions[0] ?? null;
    const latestThesis = company.investmentTheses[0] ?? null;
    const latestObservation = latestThesis?.observationLogs[0] ?? null;
    const financialAnalysis = analyzeFinancialSnapshots(
      company.financialSnapshots,
    );
    const gapAnalysis = analyzeThesisGap({
      snapshots: company.financialSnapshots,
      thesis: latestThesis,
      observation: latestObservation,
    });

    return {
      companyId: company.id,
      snapshotCount: company.financialSnapshots.length,
      decision: latestDecision?.decision ?? null,
      priceSummary: buildPriceSummary(
        latestDecision,
        latestObservation,
        company.currency,
      ),
      latestObservation: latestObservation
        ? {
            observedAt: latestObservation.observedAt.toISOString(),
            summary: latestObservation.summary,
          }
        : null,
      isWatchlist:
        latestDecision?.decision === DecisionType.BUY ||
        latestDecision?.decision === DecisionType.MONITOR,
      isDataInsufficient: company.financialSnapshots.length < 2,
      card: buildCompanyCard({
        company: {
          ticker: company.ticker,
          name: company.name,
          exchange: company.exchange,
          industry: company.industry,
        },
        snapshots: company.financialSnapshots,
        financialAnalysis,
        latestDecision,
        hasThesis: Boolean(latestThesis),
        hasObservation: Boolean(latestObservation),
        gapAnalysis,
      }),
    };
  });
}

export type CompanyCardGalleryItem = Awaited<
  ReturnType<typeof getCompanyCardGalleryItems>
>[number];

function buildPriceSummary(
  decision: {
    decisionDate: Date;
    decisionPrice: { toString(): string } | null;
    currency: string | null;
  } | null,
  observation: {
    currentPrice: { toString(): string } | null;
  } | null,
  companyCurrency: string,
) {
  const decisionPrice = decimalToNumber(decision?.decisionPrice);
  const currentPrice = decimalToNumber(observation?.currentPrice);
  const changePercent =
    decisionPrice !== null && decisionPrice !== 0 && currentPrice !== null
      ? ((currentPrice - decisionPrice) / Math.abs(decisionPrice)) * 100
      : null;

  return {
    decisionPrice: formatPrice(
      decisionPrice,
      decision?.currency ?? companyCurrency,
    ),
    currentPrice: formatPrice(currentPrice, companyCurrency),
    changePercent,
    elapsedDays: decision
      ? differenceInTokyoCalendarDays(new Date(), decision.decisionDate)
      : null,
  };
}

function formatPrice(value: number | null, currency: string) {
  if (value === null) {
    return "No data";
  }

  return `${new Intl.NumberFormat("ja-JP", {
    useGrouping: true,
    maximumFractionDigits: 4,
  }).format(value)} ${currency}`;
}

function differenceInTokyoCalendarDays(later: Date, earlier: Date) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const laterParts = getDateParts(formatter, later);
  const earlierParts = getDateParts(formatter, earlier);

  return Math.max(
    0,
    Math.floor(
      (Date.UTC(laterParts.year, laterParts.month - 1, laterParts.day) -
        Date.UTC(
          earlierParts.year,
          earlierParts.month - 1,
          earlierParts.day,
        )) /
        (24 * 60 * 60 * 1000),
    ),
  );
}

function getDateParts(formatter: Intl.DateTimeFormat, value: Date) {
  const parts = formatter.formatToParts(value);

  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}
