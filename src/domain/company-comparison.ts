import type {
  CompanyCardBadge,
  CompanyCardStat,
} from "@/domain/company-card";

export type ComparisonPreference = "higher" | "lower" | "none";

export const comparisonMetrics = [
  { key: "revenue", label: "売上高", preference: "none" },
  { key: "operatingProfit", label: "営業利益", preference: "none" },
  {
    key: "operatingMargin",
    label: "営業利益率",
    preference: "higher",
  },
  { key: "roa", label: "ROA", preference: "higher" },
  { key: "stockPrice", label: "株価", preference: "none" },
  { key: "eps", label: "EPS", preference: "higher" },
  { key: "per", label: "PER", preference: "lower" },
  { key: "pbr", label: "PBR", preference: "lower" },
  {
    key: "operatingCashFlow",
    label: "営業キャッシュフロー",
    preference: "higher",
  },
  { key: "freeCashFlow", label: "フリーキャッシュフロー", preference: "higher" },
  {
    key: "dividendPerShare",
    label: "1株当たり配当",
    preference: "higher",
  },
  { key: "payoutRatio", label: "配当性向", preference: "none" },
  { key: "debtRatio", label: "負債比率", preference: "lower" },
  { key: "equityRatio", label: "自己資本比率", preference: "higher" },
  {
    key: "accountsReceivableSalesRatio",
    label: "売掛金売上比率",
    preference: "lower",
  },
  {
    key: "inventorySalesRatio",
    label: "棚卸資産売上比率",
    preference: "lower",
  },
  { key: "buybackAmount", label: "自社株買い金額", preference: "higher" },
  { key: "buybackShares", label: "自社株買い株数", preference: "higher" },
] as const satisfies ReadonlyArray<{
  key: string;
  label: string;
  preference: ComparisonPreference;
}>;

export type ComparisonMetricKey = (typeof comparisonMetrics)[number]["key"];

export type ComparisonMetricValue = {
  display: string | null;
  numeric: number | null;
  changePercent: number | null;
};

export type ComparisonSnapshot = {
  periodKey: string;
  periodLabel: string;
  periodEndDate: string;
  metrics: Record<ComparisonMetricKey, number | null>;
};

export type ComparisonCompany = {
  companyId: string;
  ticker: string;
  companyName: string;
  market: string;
  industry: string;
  snapshotCount: number;
  latestPeriodLabel: string | null;
  previousPeriodLabel: string | null;
  metrics: Record<ComparisonMetricKey, ComparisonMetricValue>;
  snapshots: ComparisonSnapshot[];
  cardStats: CompanyCardStat[];
  badges: CompanyCardBadge[];
};

export type ComparisonSummary = {
  cashPowerLeader: string | null;
  safetyLeader: string | null;
  valuationHeatCompanies: string[];
  insufficientDataCompanies: string[];
};

export function buildComparisonSummary(
  companies: ComparisonCompany[],
): ComparisonSummary {
  return {
    cashPowerLeader: getStatLeader(companies, "cashPower"),
    safetyLeader: getStatLeader(companies, "safety"),
    valuationHeatCompanies: companies
      .filter((company) =>
        company.badges.some((badge) => badge.id === "valuation-heat"),
      )
      .map((company) => company.companyName),
    insufficientDataCompanies: companies
      .filter((company) => company.snapshotCount < 2)
      .map((company) => company.companyName),
  };
}

export function getBestCompanyIds(
  companies: ComparisonCompany[],
  metricKey: ComparisonMetricKey,
  preference: ComparisonPreference,
) {
  if (preference === "none") {
    return new Set<string>();
  }

  const values = companies.flatMap((company) => {
    const value = company.metrics[metricKey].numeric;
    return value === null ? [] : [{ companyId: company.companyId, value }];
  });

  if (values.length < 2) {
    return new Set<string>();
  }

  const bestValue =
    preference === "higher"
      ? Math.max(...values.map((item) => item.value))
      : Math.min(...values.map((item) => item.value));

  return new Set(
    values
      .filter((item) => item.value === bestValue)
      .map((item) => item.companyId),
  );
}

export function getBestStatCompanyIds(
  companies: ComparisonCompany[],
  statKey: CompanyCardStat["key"],
) {
  const values = companies.map((company) => ({
    companyId: company.companyId,
    score:
      company.cardStats.find((stat) => stat.key === statKey)?.score ?? 0,
  }));

  if (values.length < 2) {
    return new Set<string>();
  }

  const bestScore = Math.max(...values.map((item) => item.score));

  if (bestScore === 0) {
    return new Set<string>();
  }

  return new Set(
    values
      .filter((item) => item.score === bestScore)
      .map((item) => item.companyId),
  );
}

function getStatLeader(
  companies: ComparisonCompany[],
  statKey: CompanyCardStat["key"],
) {
  const leaders = getBestStatCompanyIds(companies, statKey);
  const leaderNames = companies
    .filter((company) => leaders.has(company.companyId))
    .map((company) => company.companyName);

  return leaderNames.length > 0 ? leaderNames.join(" / ") : null;
}
