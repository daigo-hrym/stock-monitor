import "server-only";

import type { FinancialSnapshot } from "@/generated/prisma/client";
import {
  comparisonMetrics,
  type ComparisonCompany,
  type ComparisonMetricKey,
  type ComparisonMetricValue,
  type ComparisonSnapshot,
} from "@/domain/company-comparison";
import { decimalToNumber } from "@/domain/financial-analysis";
import { getCompanyCardGalleryItems } from "@/lib/company-card-data";
import { prisma } from "@/lib/prisma";

export async function getCompanyComparisonData(): Promise<
  ComparisonCompany[]
> {
  const [galleryItems, companies] = await Promise.all([
    getCompanyCardGalleryItems(),
    prisma.company.findMany({
      select: {
        id: true,
        ticker: true,
        name: true,
        exchange: true,
        industry: true,
        financialSnapshots: {
          orderBy: [
            { periodEndDate: "desc" },
            { fiscalYear: "desc" },
            { fiscalPeriod: "desc" },
          ],
        },
      },
      orderBy: [{ name: "asc" }, { ticker: "asc" }],
    }),
  ]);
  const galleryByCompanyId = new Map(
    galleryItems.map((item) => [item.companyId, item]),
  );

  return companies.flatMap((company) => {
    const galleryItem = galleryByCompanyId.get(company.id);

    if (!galleryItem) {
      return [];
    }

    const latest = company.financialSnapshots[0] ?? null;
    const previous = company.financialSnapshots[1] ?? null;

    return [
      {
        companyId: company.id,
        ticker: company.ticker,
        companyName: company.name,
        market: company.exchange,
        industry: company.industry || "No data",
        snapshotCount: galleryItem.snapshotCount,
        latestPeriodLabel: latest ? formatPeriod(latest) : null,
        previousPeriodLabel: previous ? formatPeriod(previous) : null,
        metrics: Object.fromEntries(
          comparisonMetrics.map((metric) => [
            metric.key,
            buildMetricValue(latest, previous, metric.key),
          ]),
        ) as Record<ComparisonMetricKey, ComparisonMetricValue>,
        snapshots: company.financialSnapshots.map(buildComparisonSnapshot),
        cardStats: galleryItem.card.stats,
        badges: galleryItem.card.badges,
      },
    ];
  });
}

function buildComparisonSnapshot(
  snapshot: FinancialSnapshot,
): ComparisonSnapshot {
  return {
    periodKey: `${snapshot.fiscalYear}:${snapshot.fiscalPeriod}`,
    periodLabel: formatPeriod(snapshot),
    periodEndDate: snapshot.periodEndDate.toISOString(),
    metrics: Object.fromEntries(
      comparisonMetrics.map((metric) => [
        metric.key,
        decimalToNumber(snapshot[metric.key]),
      ]),
    ) as Record<ComparisonMetricKey, number | null>,
  };
}

function buildMetricValue(
  latest: FinancialSnapshot | null,
  previous: FinancialSnapshot | null,
  key: ComparisonMetricKey,
): ComparisonMetricValue {
  const latestValue = latest?.[key] ?? null;
  const previousValue = previous?.[key] ?? null;
  const latestNumeric = decimalToNumber(latestValue);
  const previousNumeric = decimalToNumber(previousValue);

  return {
    display: latestValue?.toString() ?? null,
    numeric: latestNumeric,
    changePercent: calculateChange(previousNumeric, latestNumeric),
  };
}

function calculateChange(previous: number | null, latest: number | null) {
  if (previous === null || previous === 0 || latest === null) {
    return null;
  }

  return ((latest - previous) / Math.abs(previous)) * 100;
}

function formatPeriod(snapshot: FinancialSnapshot) {
  return `${snapshot.fiscalYear} ${snapshot.fiscalPeriod}`;
}
