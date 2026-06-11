import type { FinancialSnapshot } from "@/generated/prisma/client";
import type { DecisionType } from "@/generated/prisma/enums";
import type {
  FinancialAnalysisResult,
  FinancialAnalysisStatus,
} from "@/domain/financial-analysis";
import { decimalToNumber } from "@/domain/financial-analysis";
import {
  badgeDictionaryById,
  financialAnalysisLabels,
  scoreDictionaryByKey,
} from "@/domain/company-card-dictionary";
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
    Object.keys(scoreDictionaryByKey) as CompanyCardStatKey[]
  ).filter((key) => key !== "quality");
  const explanations = baseStats.map((key) =>
    buildStatExplanation(key, analysis, scores[key]),
  );
  const qualitySources = explanations.filter((stat) =>
    ["profitability", "cashPower", "safety"].includes(stat.key),
  );

  return (
    Object.keys(scoreDictionaryByKey) as CompanyCardStatKey[]
  ).map((key) => {
    const definition = scoreDictionaryByKey[key];

    if (key !== "quality") {
      return explanations.find((stat) => stat.key === key)!;
    }

    return {
      key,
      label: definition.name,
      score: scores[key],
      shortDescription: definition.shortDescription,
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
      relatedMetrics: definition.relatedMetrics,
    };
  });
}

function buildStatExplanation(
  key: Exclude<CompanyCardStatKey, "quality">,
  analysis: FinancialAnalysisResult[],
  score: number,
): CompanyCardStat {
  const definition = scoreDictionaryByKey[key];
  const factors = definition.analysisIds.map((id) => {
    const result = analysis.find((item) => item.id === id);
    return {
      label: financialAnalysisLabels[id] ?? id,
      status: result?.status ?? "insufficient_data",
    };
  });

  return {
    key,
    label: definition.name,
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
        "確認できる期間のfreeCashFlowが継続してプラスと判定されました。",
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "operating_margin_trend", "positive")) {
    badges.push(
      positiveBadge(
        "margin-climber",
        "operatingMarginが比較期間で改善傾向と判定されました。",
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
        "最新のdividendPerShareがプラスで、payoutRatioが過剰ではないと判定されました。",
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "financial_safety", "positive")) {
    badges.push(
      positiveBadge(
        "balance-shield",
        "debtRatioが60%以下かつequityRatioが40%以上の基準を満たしました。",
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
        "EPSと株価の方向性が整合、またはsharesOutstandingが減少傾向と判定されました。",
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "accounts_receivable_ratio", "warning")) {
    badges.push(
      watchBadge(
        "receivable-watch",
        "accountsReceivableSalesRatioが比較期間で悪化傾向と判定されました。",
      ),
    );
  }
  if (hasAnalysisStatus(analysis, "inventory_ratio", "warning")) {
    badges.push(
      watchBadge(
        "inventory-watch",
        "inventorySalesRatioが比較期間で悪化傾向と判定されました。",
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
        "Mock Financial AnalysisまたはGap AnalysisでPER / PBRの上昇が検知されました。",
      ),
    );
  }
  if (gapStatus === "warning") {
    const definition = badgeDictionaryById["thesis-break-alert"];
    badges.push({
      id: definition.id,
      label: definition.name,
      tone: "warning",
      type: definition.type,
      description: definition.description,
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
  reason: string,
): CompanyCardBadge {
  const definition = badgeDictionaryById[id];

  return {
    id,
    label: definition.name,
    tone: "positive",
    type: definition.type,
    description: definition.description,
    reason,
    relatedMetrics: definition.relatedMetrics,
  };
}

function watchBadge(
  id: string,
  reason: string,
): CompanyCardBadge {
  const definition = badgeDictionaryById[id];

  return {
    id,
    label: definition.name,
    tone: "watch",
    type: definition.type,
    description: definition.description,
    reason,
    relatedMetrics: definition.relatedMetrics,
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
