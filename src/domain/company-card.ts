import type { FinancialSnapshot } from "@/generated/prisma/client";
import type { DecisionType } from "@/generated/prisma/enums";
import type {
  FinancialAnalysisResult,
  FinancialAnalysisStatus,
} from "@/domain/financial-analysis";
import { decimalToNumber } from "@/domain/financial-analysis";
import {
  summarizeThesisGapStatus,
  type ThesisGapAnalysisResult,
  type ThesisGapAnalysisStatus,
} from "@/domain/thesis-gap-analysis";

export type CompanyCardStatKey =
  | "growth"
  | "profitability"
  | "cashPower"
  | "safety"
  | "shareholderReturn"
  | "valuation"
  | "quality"
  | "momentum";

export type CompanyCardStat = {
  key: CompanyCardStatKey;
  label: string;
  score: number;
  shortDescription: string;
  explanation: string;
  positiveFactors: string[];
  neutralFactors: string[];
  negativeFactors: string[];
  insufficientDataFactors: string[];
  relatedMetrics: string[];
};

export type CompanyCardBadge = {
  id: string;
  label: string;
  tone: "positive" | "watch" | "warning";
  type: "positive" | "warning" | "neutral";
  description: string;
  reason: string;
  relatedMetrics: string[];
};

export type CompanyCardData = {
  ticker: string;
  companyName: string;
  market: string;
  industry: string;
  mainAttribute: string;
  subAttributes: string[];
  cardType: string;
  level: number;
  stats: CompanyCardStat[];
  badges: CompanyCardBadge[];
  thesisStatus: string;
  gapStatus: ThesisGapAnalysisStatus;
  hasAlert: boolean;
};

type CompanyCardInput = {
  company: {
    ticker: string;
    name: string;
    exchange: string;
    industry: string;
  };
  snapshots: FinancialSnapshot[];
  financialAnalysis: FinancialAnalysisResult[];
  latestDecision: {
    decision: DecisionType;
  } | null;
  hasThesis: boolean;
  hasObservation: boolean;
  gapAnalysis: ThesisGapAnalysisResult[];
};

const statusScores: Record<FinancialAnalysisStatus, number> = {
  positive: 80,
  neutral: 55,
  warning: 30,
  insufficient_data: 0,
};

const statLabels: Record<CompanyCardStatKey, string> = {
  growth: "Growth",
  profitability: "Profitability",
  cashPower: "Cash Power",
  safety: "Safety",
  shareholderReturn: "Shareholder Return",
  valuation: "Valuation",
  quality: "Quality",
  momentum: "Momentum",
};

type StatDefinition = {
  shortDescription: string;
  analysisIds: string[];
  relatedMetrics: string[];
};

const analysisLabels: Record<string, string> = {
  revenue_trend: "Revenue trend",
  operating_profit_trend: "Operating profit trend",
  operating_margin_trend: "Operating margin trend",
  roa_trend: "ROA trend",
  eps_stock_alignment: "EPS and stock price alignment",
  valuation_multiples: "PER / PBR trend",
  profit_cash_flow_alignment: "Operating profit and operating CF alignment",
  free_cash_flow: "Free cash flow stability",
  payout_ratio: "Payout ratio",
  financial_safety: "Debt and equity balance",
  accounts_receivable_ratio: "Accounts receivable / sales trend",
  inventory_ratio: "Inventory / sales trend",
  buybacks: "Share buybacks",
  shares_outstanding: "Shares outstanding trend",
};

const statDefinitions: Record<CompanyCardStatKey, StatDefinition> = {
  growth: {
    shortDescription: "売上成長とEPS・株価の整合性を確認します。",
    analysisIds: ["revenue_trend", "eps_stock_alignment"],
    relatedMetrics: ["revenue", "eps", "stockPrice"],
  },
  profitability: {
    shortDescription: "利益成長、利益率、資産効率を確認します。",
    analysisIds: [
      "operating_profit_trend",
      "operating_margin_trend",
      "roa_trend",
    ],
    relatedMetrics: ["operatingProfit", "operatingMargin", "roa"],
  },
  cashPower: {
    shortDescription: "利益の現金化とFCFの安定性を確認します。",
    analysisIds: ["profit_cash_flow_alignment", "free_cash_flow"],
    relatedMetrics: [
      "operatingProfit",
      "operatingCashFlow",
      "freeCashFlow",
    ],
  },
  safety: {
    shortDescription: "財務安全性と運転資本の悪化兆候を確認します。",
    analysisIds: [
      "financial_safety",
      "accounts_receivable_ratio",
      "inventory_ratio",
    ],
    relatedMetrics: [
      "debtRatio",
      "equityRatio",
      "accountsReceivableSalesRatio",
      "inventorySalesRatio",
    ],
  },
  shareholderReturn: {
    shortDescription: "配当、自社株買い、株式数の変化を確認します。",
    analysisIds: ["payout_ratio", "buybacks", "shares_outstanding"],
    relatedMetrics: [
      "dividendPerShare",
      "payoutRatio",
      "buybackAmount",
      "buybackShares",
      "sharesOutstanding",
    ],
  },
  valuation: {
    shortDescription: "PER・PBRとEPS・株価の関係を確認します。",
    analysisIds: ["valuation_multiples", "eps_stock_alignment"],
    relatedMetrics: ["per", "pbr", "eps", "stockPrice"],
  },
  quality: {
    shortDescription: "収益性、Cash Power、安全性を総合します。",
    analysisIds: [],
    relatedMetrics: [
      "operatingMargin",
      "roa",
      "operatingCashFlow",
      "freeCashFlow",
      "debtRatio",
      "equityRatio",
    ],
  },
  momentum: {
    shortDescription: "売上・利益・EPSと株価の方向性を確認します。",
    analysisIds: [
      "revenue_trend",
      "operating_profit_trend",
      "eps_stock_alignment",
    ],
    relatedMetrics: ["revenue", "operatingProfit", "eps", "stockPrice"],
  },
};

export function buildCompanyCard(input: CompanyCardInput): CompanyCardData {
  const scores = buildFinancialStats(input.financialAnalysis);
  const stats = buildStatExplanations(input.financialAnalysis, scores);
  const rankedStats = stats
    .filter((stat) => stat.score > 0)
    .sort((left, right) => right.score - left.score);
  const gapStatus = summarizeThesisGapStatus(input.gapAnalysis);

  return {
    ticker: input.company.ticker,
    companyName: input.company.name,
    market: input.company.exchange,
    industry: input.company.industry || "No data",
    mainAttribute: rankedStats[0]?.label ?? "Unclassified",
    subAttributes: rankedStats.slice(1, 3).map((stat) => stat.label),
    cardType: getCardType(input.latestDecision?.decision),
    level: getLevel(input, gapStatus),
    stats,
    badges: buildBadges(
      input.snapshots,
      input.financialAnalysis,
      input.gapAnalysis,
      gapStatus,
    ),
    thesisStatus: getThesisStatus(
      input.latestDecision?.decision,
      input.hasThesis,
    ),
    gapStatus,
    hasAlert: gapStatus === "warning",
  };
}

function buildStatExplanations(
  analysis: FinancialAnalysisResult[],
  scores: Record<CompanyCardStatKey, number>,
): CompanyCardStat[] {
  const baseStats = (
    Object.keys(statDefinitions) as CompanyCardStatKey[]
  ).filter((key) => key !== "quality");
  const explanations = baseStats.map((key) =>
    buildStatExplanation(key, analysis, scores[key]),
  );
  const qualitySources = explanations.filter((stat) =>
    ["profitability", "cashPower", "safety"].includes(stat.key),
  );

  return (
    Object.keys(statDefinitions) as CompanyCardStatKey[]
  ).map((key) => {
    if (key !== "quality") {
      return explanations.find((stat) => stat.key === key)!;
    }

    return {
      key,
      label: statLabels[key],
      score: scores[key],
      shortDescription: statDefinitions[key].shortDescription,
      explanation:
        "Profitability、Cash Power、Safetyの3スコアを単純平均して算出します。",
      positiveFactors: qualitySources.flatMap((stat) =>
        stat.score >= 70 ? [`${stat.label}: ${stat.score}/100`] : [],
      ),
      neutralFactors: qualitySources.flatMap((stat) =>
        stat.score >= 45 && stat.score < 70
          ? [`${stat.label}: ${stat.score}/100`]
          : [],
      ),
      negativeFactors: qualitySources.flatMap((stat) =>
        stat.score > 0 && stat.score < 45
          ? [`${stat.label}: ${stat.score}/100`]
          : [],
      ),
      insufficientDataFactors: qualitySources.flatMap((stat) =>
        stat.score === 0 ? [`${stat.label}: insufficient data`] : [],
      ),
      relatedMetrics: statDefinitions[key].relatedMetrics,
    };
  });
}

function buildStatExplanation(
  key: Exclude<CompanyCardStatKey, "quality">,
  analysis: FinancialAnalysisResult[],
  score: number,
): CompanyCardStat {
  const definition = statDefinitions[key];
  const factors = definition.analysisIds.map((id) => {
    const result = analysis.find((item) => item.id === id);
    return {
      label: analysisLabels[id] ?? id,
      status: result?.status ?? "insufficient_data",
    };
  });

  return {
    key,
    label: statLabels[key],
    score,
    shortDescription: definition.shortDescription,
    explanation:
      "構成項目をpositive=80、neutral=55、warning=30、insufficient_data=0として単純平均し、整数に丸めています。",
    positiveFactors: factors
      .filter((factor) => factor.status === "positive")
      .map((factor) => `${factor.label}: positive contribution (80/100)`),
    neutralFactors: factors
      .filter((factor) => factor.status === "neutral")
      .map((factor) => `${factor.label}: neutral contribution (55/100)`),
    negativeFactors: factors
      .filter((factor) => factor.status === "warning")
      .map((factor) => `${factor.label}: warning contribution (30/100)`),
    insufficientDataFactors: factors
      .filter((factor) => factor.status === "insufficient_data")
      .map((factor) => `${factor.label}: insufficient data (0/100)`),
    relatedMetrics: definition.relatedMetrics,
  };
}

function buildFinancialStats(
  analysis: FinancialAnalysisResult[],
): Record<CompanyCardStatKey, number> {
  const growth = averageAnalysisScores(analysis, [
    "revenue_trend",
    "eps_stock_alignment",
  ]);
  const profitability = averageAnalysisScores(analysis, [
    "operating_profit_trend",
    "operating_margin_trend",
    "roa_trend",
  ]);
  const cashPower = averageAnalysisScores(analysis, [
    "profit_cash_flow_alignment",
    "free_cash_flow",
  ]);
  const safety = averageAnalysisScores(analysis, [
    "financial_safety",
    "accounts_receivable_ratio",
    "inventory_ratio",
  ]);
  const shareholderReturn = averageAnalysisScores(analysis, [
    "payout_ratio",
    "buybacks",
    "shares_outstanding",
  ]);
  const valuation = averageAnalysisScores(analysis, [
    "valuation_multiples",
    "eps_stock_alignment",
  ]);
  const quality = averageNumbers([profitability, cashPower, safety]);
  const momentum = averageAnalysisScores(analysis, [
    "revenue_trend",
    "operating_profit_trend",
    "eps_stock_alignment",
  ]);

  return {
    growth,
    profitability,
    cashPower,
    safety,
    shareholderReturn,
    valuation,
    quality,
    momentum,
  };
}

function averageAnalysisScores(
  analysis: FinancialAnalysisResult[],
  ids: string[],
) {
  const scores = ids.map((id) => {
    const result = analysis.find((item) => item.id === id);
    return result ? statusScores[result.status] : 0;
  });

  return averageNumbers(scores);
}

function averageNumbers(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return Math.round(
    values.reduce((total, value) => total + value, 0) / values.length,
  );
}

function buildBadges(
  snapshots: FinancialSnapshot[],
  analysis: FinancialAnalysisResult[],
  gapAnalysis: ThesisGapAnalysisResult[],
  gapStatus: ThesisGapAnalysisStatus,
) {
  const badges: CompanyCardBadge[] = [];
  const latestSnapshot = [...snapshots].sort(
    (left, right) =>
      left.periodEndDate.getTime() - right.periodEndDate.getTime(),
  ).at(-1);

  if (hasAnalysisStatus(analysis, "free_cash_flow", "positive")) {
    badges.push(
      positiveBadge(
        "cash-engine",
        "Cash Engine",
        "FCFの安定性を示すBadgeです。",
        "確認できる期間のfreeCashFlowが継続してプラスと判定されました。",
        ["freeCashFlow"],
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "operating_margin_trend", "positive")) {
    badges.push(
      positiveBadge(
        "margin-climber",
        "Margin Climber",
        "営業利益率の改善傾向を示すBadgeです。",
        "operatingMarginが比較期間で改善傾向と判定されました。",
        ["operatingMargin"],
      ),
    );
  }
  if (
    hasAnalysisStatus(analysis, "payout_ratio", "positive") &&
    (decimalToNumber(latestSnapshot?.dividendPerShare) ?? 0) > 0
  ) {
    badges.push(
      positiveBadge(
        "dividend-knight",
        "Dividend Knight",
        "配当実績と配当性向の健全性を示すBadgeです。",
        "最新のdividendPerShareがプラスで、payoutRatioが過剰ではないと判定されました。",
        ["dividendPerShare", "payoutRatio"],
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "financial_safety", "positive")) {
    badges.push(
      positiveBadge(
        "balance-shield",
        "Balance Shield",
        "負債比率と自己資本比率による財務安全性を示すBadgeです。",
        "debtRatioが60%以下かつequityRatioが40%以上の基準を満たしました。",
        ["debtRatio", "equityRatio"],
      ),
    );
  }
  if (
    hasAnalysisStatus(analysis, "eps_stock_alignment", "positive") ||
    hasAnalysisStatus(analysis, "shares_outstanding", "positive")
  ) {
    badges.push(
      positiveBadge(
        "eps-booster",
        "EPS Booster",
        "EPSの改善または発行済株式数の減少を示すBadgeです。",
        "EPSと株価の方向性が整合、またはsharesOutstandingが減少傾向と判定されました。",
        ["eps", "stockPrice", "sharesOutstanding"],
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "accounts_receivable_ratio", "warning")) {
    badges.push(
      watchBadge(
        "receivable-watch",
        "Receivable Watch",
        "売掛金の増加ペースを確認するための注意Badgeです。",
        "accountsReceivableSalesRatioが比較期間で悪化傾向と判定されました。",
        ["accountsReceivable", "accountsReceivableSalesRatio", "revenue"],
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "inventory_ratio", "warning")) {
    badges.push(
      watchBadge(
        "inventory-watch",
        "Inventory Watch",
        "在庫の増加ペースを確認するための注意Badgeです。",
        "inventorySalesRatioが比較期間で悪化傾向と判定されました。",
        ["inventory", "inventorySalesRatio", "revenue"],
      ),
    );
  }
  if (
    hasAnalysisStatus(analysis, "valuation_multiples", "warning") ||
    gapAnalysis.some(
      (result) =>
        result.id === "valuation_change" &&
        (result.status === "watch" || result.status === "warning"),
    )
  ) {
    badges.push(
      watchBadge(
        "valuation-heat",
        "Valuation Heat",
        "PER・PBRの上昇による評価過熱を確認するBadgeです。",
        "Mock Financial AnalysisまたはGap AnalysisでPER / PBRの上昇が検知されました。",
        ["per", "pbr", "eps", "stockPrice"],
      ),
    );
  }
  if (gapStatus === "warning") {
    badges.push({
      id: "thesis-break-alert",
      label: "Thesis Break Alert",
      tone: "warning",
      type: "warning",
      description: "投資仮説との重大なギャップを確認するBadgeです。",
      reason:
        "Mock Gap Analysisの総合statusがwarningです。個別のGap Analysis項目を人間が確認してください。",
      relatedMetrics: gapAnalysis
        .filter((result) => result.status === "warning")
        .map((result) => result.id),
    });
  }

  return badges;
}

function hasAnalysisStatus(
  analysis: FinancialAnalysisResult[],
  id: string,
  status: FinancialAnalysisStatus,
) {
  return analysis.some((result) => result.id === id && result.status === status);
}

function positiveBadge(
  id: string,
  label: string,
  description: string,
  reason: string,
  relatedMetrics: string[],
): CompanyCardBadge {
  return {
    id,
    label,
    tone: "positive",
    type: "positive",
    description,
    reason,
    relatedMetrics,
  };
}

function watchBadge(
  id: string,
  label: string,
  description: string,
  reason: string,
  relatedMetrics: string[],
): CompanyCardBadge {
  return {
    id,
    label,
    tone: "watch",
    type: "warning",
    description,
    reason,
    relatedMetrics,
  };
}

function getCardType(decision: DecisionType | undefined) {
  switch (decision) {
    case "BUY":
      return "Thesis Card";
    case "MONITOR":
      return "Watch Card";
    case "PASS":
      return "Archive Card";
    case "EXIT":
      return "Exit Card";
    default:
      return "Research Card";
  }
}

function getThesisStatus(
  decision: DecisionType | undefined,
  hasThesis: boolean,
) {
  if (!hasThesis) {
    return "Not set";
  }

  switch (decision) {
    case "BUY":
      return "Active BUY";
    case "MONITOR":
      return "Active MONITOR";
    case "PASS":
      return "Recorded PASS";
    case "EXIT":
      return "Recorded EXIT";
    default:
      return "Recorded";
  }
}

function getLevel(
  input: CompanyCardInput,
  gapStatus: ThesisGapAnalysisStatus,
) {
  let level = 1;

  if (input.snapshots.length >= 2) {
    level = 2;
  }
  if (
    input.financialAnalysis.some(
      (result) => result.status !== "insufficient_data",
    )
  ) {
    level = Math.max(level, 3);
  }
  if (input.latestDecision) {
    level = Math.max(level, 4);
  }
  if (input.hasThesis) {
    level = Math.max(level, 5);
  }
  if (input.hasObservation) {
    level = Math.max(level, 6);
  }
  if (
    input.snapshots.length >= 2 &&
    input.hasThesis &&
    input.hasObservation &&
    gapStatus !== "insufficient_data"
  ) {
    level = 7;
  }

  return level;
}
