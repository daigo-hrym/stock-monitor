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
};

export type CompanyCardBadge = {
  id: string;
  label: string;
  tone: "positive" | "watch" | "warning";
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

export function buildCompanyCard(input: CompanyCardInput): CompanyCardData {
  const scores = buildFinancialStats(input.financialAnalysis);
  const stats = (Object.keys(statLabels) as CompanyCardStatKey[]).map((key) => ({
    key,
    label: statLabels[key],
    score: scores[key],
  }));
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
    badges.push(positiveBadge("cash-engine", "Cash Engine"));
  }
  if (hasAnalysisStatus(analysis, "operating_margin_trend", "positive")) {
    badges.push(positiveBadge("margin-climber", "Margin Climber"));
  }
  if (
    hasAnalysisStatus(analysis, "payout_ratio", "positive") &&
    (decimalToNumber(latestSnapshot?.dividendPerShare) ?? 0) > 0
  ) {
    badges.push(positiveBadge("dividend-knight", "Dividend Knight"));
  }
  if (hasAnalysisStatus(analysis, "financial_safety", "positive")) {
    badges.push(positiveBadge("balance-shield", "Balance Shield"));
  }
  if (
    hasAnalysisStatus(analysis, "eps_stock_alignment", "positive") ||
    hasAnalysisStatus(analysis, "shares_outstanding", "positive")
  ) {
    badges.push(positiveBadge("eps-booster", "EPS Booster"));
  }
  if (hasAnalysisStatus(analysis, "accounts_receivable_ratio", "warning")) {
    badges.push(watchBadge("receivable-watch", "Receivable Watch"));
  }
  if (hasAnalysisStatus(analysis, "inventory_ratio", "warning")) {
    badges.push(watchBadge("inventory-watch", "Inventory Watch"));
  }
  if (
    hasAnalysisStatus(analysis, "valuation_multiples", "warning") ||
    gapAnalysis.some(
      (result) =>
        result.id === "valuation_change" &&
        (result.status === "watch" || result.status === "warning"),
    )
  ) {
    badges.push(watchBadge("valuation-heat", "Valuation Heat"));
  }
  if (gapStatus === "warning") {
    badges.push({
      id: "thesis-break-alert",
      label: "Thesis Break Alert",
      tone: "warning",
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

function positiveBadge(id: string, label: string): CompanyCardBadge {
  return { id, label, tone: "positive" };
}

function watchBadge(id: string, label: string): CompanyCardBadge {
  return { id, label, tone: "watch" };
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
