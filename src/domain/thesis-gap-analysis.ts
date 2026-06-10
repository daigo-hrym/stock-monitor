import type { FinancialSnapshot } from "@/generated/prisma/client";
import { decimalToNumber } from "@/domain/financial-analysis";

export type ThesisGapAnalysisStatus =
  | "on_track"
  | "watch"
  | "warning"
  | "insufficient_data";

export type ThesisGapAnalysisResult = {
  id: string;
  title: string;
  status: ThesisGapAnalysisStatus;
  reason: string;
};

export function summarizeThesisGapStatus(
  results: ThesisGapAnalysisResult[],
): ThesisGapAnalysisStatus {
  if (results.some((result) => result.status === "warning")) {
    return "warning";
  }

  if (results.some((result) => result.status === "watch")) {
    return "watch";
  }

  if (
    results.length === 0 ||
    results.every((result) => result.status === "insufficient_data")
  ) {
    return "insufficient_data";
  }

  return "on_track";
}

type DecimalLike = {
  toString(): string;
};

export type ThesisGapAnalysisInput = {
  snapshots: FinancialSnapshot[];
  thesis: {
    thesis: string;
    expectedScenario: string;
    riskScenario: string;
    exitStrategy: string;
    thesisBreakCondition: string;
    investmentDecision: {
      decisionPrice: DecimalLike | null;
    };
  } | null;
  observation: {
    currentPrice: DecimalLike | null;
    summary: string;
    financialNotes: string | null;
    priceNotes: string | null;
    newsNotes: string | null;
    humanMemo: string | null;
  } | null;
};

const definitions = [
  { id: "price_change", title: "判断時点からの株価変化" },
  { id: "valuation_change", title: "PER / PBRの上昇" },
  { id: "profitability_direction", title: "営業利益率 / ROAの方向" },
  { id: "free_cash_flow", title: "FCFの悪化" },
  { id: "working_capital", title: "運転資本比率の悪化" },
  { id: "payout_ratio", title: "配当性向の過剰化" },
  { id: "thesis_break_signals", title: "仮説崩壊条件の兆候" },
] as const;

export function analyzeThesisGap(
  input: ThesisGapAnalysisInput,
): ThesisGapAnalysisResult[] {
  if (!input.thesis) {
    return insufficientAll("分析対象のInvestment Thesisがありません。");
  }

  const snapshots = [...input.snapshots].sort(
    (left, right) =>
      left.periodEndDate.getTime() - right.periodEndDate.getTime(),
  );
  const previous = snapshots.at(-2) ?? null;
  const latest = snapshots.at(-1) ?? null;

  return [
    analyzePriceChange(input.thesis, input.observation),
    analyzeValuationChange(previous, latest),
    analyzeProfitabilityDirection(previous, latest),
    analyzeFreeCashFlow(previous, latest),
    analyzeWorkingCapital(previous, latest),
    analyzePayoutRatio(latest),
    analyzeThesisBreakSignals(input.thesis, input.observation),
  ];
}

function analyzePriceChange(
  thesis: NonNullable<ThesisGapAnalysisInput["thesis"]>,
  observation: ThesisGapAnalysisInput["observation"],
): ThesisGapAnalysisResult {
  const id = "price_change";
  const title = "判断時点からの株価変化";
  const decisionPrice = decimalToNumber(
    thesis.investmentDecision.decisionPrice,
  );
  const currentPrice = decimalToNumber(observation?.currentPrice);

  if (
    decisionPrice === null ||
    decisionPrice === 0 ||
    currentPrice === null
  ) {
    return insufficient(id, title, "判断価格または最新の現在株価がありません。");
  }

  const change = ((currentPrice - decisionPrice) / Math.abs(decisionPrice)) * 100;
  const magnitude = Math.abs(change);
  const reason = `判断価格 ${formatNumber(decisionPrice)} → 現在株価 ${formatNumber(currentPrice)}（${formatSigned(change)}%）。`;

  if (magnitude >= 30) {
    return result(id, title, "warning", `30%以上変動しています。${reason}`);
  }

  if (magnitude >= 15) {
    return result(id, title, "watch", `15%以上変動しています。${reason}`);
  }

  return result(id, title, "on_track", `変動は15%未満です。${reason}`);
}

function analyzeValuationChange(
  previous: FinancialSnapshot | null,
  latest: FinancialSnapshot | null,
): ThesisGapAnalysisResult {
  const id = "valuation_change";
  const title = "PER / PBRの上昇";
  const perChange = calculatePercentChange(previous?.per, latest?.per);
  const pbrChange = calculatePercentChange(previous?.pbr, latest?.pbr);

  if (perChange === null || pbrChange === null) {
    return insufficient(id, title, "PER / PBRの比較可能な2期分データがありません。");
  }

  const reason = `PER ${formatSigned(perChange)}%、PBR ${formatSigned(pbrChange)}%。`;
  if (
    perChange >= 25 ||
    pbrChange >= 25 ||
    (perChange >= 15 && pbrChange >= 15)
  ) {
    return result(id, title, "warning", `評価倍率が大きく上昇しています。${reason}`);
  }

  if (perChange >= 10 || pbrChange >= 10) {
    return result(id, title, "watch", `評価倍率の上昇を確認してください。${reason}`);
  }

  return result(id, title, "on_track", `評価倍率に急上昇はありません。${reason}`);
}

function analyzeProfitabilityDirection(
  previous: FinancialSnapshot | null,
  latest: FinancialSnapshot | null,
): ThesisGapAnalysisResult {
  const id = "profitability_direction";
  const title = "営業利益率 / ROAの方向";
  const marginChange = calculatePointChange(
    previous?.operatingMargin,
    latest?.operatingMargin,
  );
  const roaChange = calculatePointChange(previous?.roa, latest?.roa);

  if (marginChange === null || roaChange === null) {
    return insufficient(
      id,
      title,
      "営業利益率 / ROAの比較可能な2期分データがありません。",
    );
  }

  const reason = `営業利益率 ${formatSigned(marginChange)}pt、ROA ${formatSigned(roaChange)}pt。`;
  if (
    (marginChange <= -2 && roaChange < 0) ||
    (roaChange <= -2 && marginChange < 0)
  ) {
    return result(id, title, "warning", `収益性指標が仮説と逆方向へ大きく動いています。${reason}`);
  }

  if (marginChange < 0 || roaChange < 0) {
    return result(id, title, "watch", `収益性指標の一部が悪化しています。${reason}`);
  }

  return result(id, title, "on_track", `収益性指標は維持または改善しています。${reason}`);
}

function analyzeFreeCashFlow(
  previous: FinancialSnapshot | null,
  latest: FinancialSnapshot | null,
): ThesisGapAnalysisResult {
  const id = "free_cash_flow";
  const title = "FCFの悪化";
  const previousValue = decimalToNumber(previous?.freeCashFlow);
  const latestValue = decimalToNumber(latest?.freeCashFlow);

  if (previousValue === null || latestValue === null) {
    return insufficient(id, title, "FCFの比較可能な2期分データがありません。");
  }

  if (previousValue > 0 && latestValue < 0) {
    return result(
      id,
      title,
      "warning",
      `FCFがプラスからマイナスへ転じています（${formatNumber(previousValue)} → ${formatNumber(latestValue)}）。`,
    );
  }

  const change = calculatePercentChange(previousValue, latestValue);
  if (change !== null && change <= -30) {
    return result(id, title, "warning", `FCFが30%以上悪化しています（${formatSigned(change)}%）。`);
  }

  if (change !== null && change <= -10) {
    return result(id, title, "watch", `FCFが10%以上悪化しています（${formatSigned(change)}%）。`);
  }

  return result(
    id,
    title,
    "on_track",
    `FCFに大幅な悪化はありません（${formatNumber(previousValue)} → ${formatNumber(latestValue)}）。`,
  );
}

function analyzeWorkingCapital(
  previous: FinancialSnapshot | null,
  latest: FinancialSnapshot | null,
): ThesisGapAnalysisResult {
  const id = "working_capital";
  const title = "運転資本比率の悪化";
  const receivableChange = calculatePercentChange(
    previous?.accountsReceivableSalesRatio,
    latest?.accountsReceivableSalesRatio,
  );
  const inventoryChange = calculatePercentChange(
    previous?.inventorySalesRatio,
    latest?.inventorySalesRatio,
  );

  if (receivableChange === null || inventoryChange === null) {
    return insufficient(
      id,
      title,
      "売掛金・棚卸資産売上比率の比較可能な2期分データがありません。",
    );
  }

  const reason = `売掛金売上比率 ${formatSigned(receivableChange)}%、棚卸資産売上比率 ${formatSigned(inventoryChange)}%。`;
  if (
    receivableChange >= 25 ||
    inventoryChange >= 25 ||
    (receivableChange >= 10 && inventoryChange >= 10)
  ) {
    return result(id, title, "warning", `運転資本比率が大きく悪化しています。${reason}`);
  }

  if (receivableChange >= 10 || inventoryChange >= 10) {
    return result(id, title, "watch", `運転資本比率の上昇を確認してください。${reason}`);
  }

  return result(id, title, "on_track", `運転資本比率に大幅な悪化はありません。${reason}`);
}

function analyzePayoutRatio(
  latest: FinancialSnapshot | null,
): ThesisGapAnalysisResult {
  const id = "payout_ratio";
  const title = "配当性向の過剰化";
  const payoutRatio = normalizePercentage(
    decimalToNumber(latest?.payoutRatio),
  );

  if (payoutRatio === null) {
    return insufficient(id, title, "最新期の配当性向がありません。");
  }

  if (payoutRatio > 100) {
    return result(id, title, "warning", `配当性向は${formatNumber(payoutRatio)}%で100%を超えています。`);
  }

  if (payoutRatio > 70) {
    return result(id, title, "watch", `配当性向は${formatNumber(payoutRatio)}%で高めです。`);
  }

  return result(id, title, "on_track", `配当性向は${formatNumber(payoutRatio)}%です。`);
}

function analyzeThesisBreakSignals(
  thesis: NonNullable<ThesisGapAnalysisInput["thesis"]>,
  observation: ThesisGapAnalysisInput["observation"],
): ThesisGapAnalysisResult {
  const id = "thesis_break_signals";
  const title = "仮説崩壊条件の兆候";

  if (!observation) {
    return insufficient(id, title, "最新のObservation Logがありません。");
  }

  const observationText = [
    observation.summary,
    observation.financialNotes,
    observation.priceNotes,
    observation.newsNotes,
    observation.humanMemo,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (!observationText.trim()) {
    return insufficient(id, title, "観察ログに比較可能なテキストがありません。");
  }

  const conditionTokens = extractConditionTokens(thesis.thesisBreakCondition);
  const matchedTokens = conditionTokens.filter((token) =>
    observationText.includes(token),
  );
  const warningWords = [
    "悪化",
    "下方修正",
    "失注",
    "赤字",
    "減損",
    "不正",
    "停止",
    "撤退",
    "破綻",
    "違反",
  ].filter((word) => observationText.includes(word));

  if (matchedTokens.length > 0 || warningWords.length > 0) {
    const signals = [...new Set([...matchedTokens, ...warningWords])].slice(0, 5);
    return result(
      id,
      title,
      "warning",
      `仮説崩壊条件に関連する語句を観察ログで検出しました: ${signals.join("、")}。人間による文脈確認が必要です。`,
    );
  }

  return result(
    id,
    title,
    "on_track",
    "観察ログ内に仮説崩壊条件と明確に一致する語句は見つかりませんでした。",
  );
}

function calculatePercentChange(
  previous: DecimalLike | number | null | undefined,
  latest: DecimalLike | number | null | undefined,
) {
  const previousValue = decimalToNumber(previous);
  const latestValue = decimalToNumber(latest);

  if (
    previousValue === null ||
    latestValue === null ||
    previousValue === 0
  ) {
    return null;
  }

  return ((latestValue - previousValue) / Math.abs(previousValue)) * 100;
}

function calculatePointChange(
  previous: DecimalLike | null | undefined,
  latest: DecimalLike | null | undefined,
) {
  const previousValue = normalizePercentage(decimalToNumber(previous));
  const latestValue = normalizePercentage(decimalToNumber(latest));

  if (previousValue === null || latestValue === null) {
    return null;
  }

  return latestValue - previousValue;
}

function normalizePercentage(value: number | null) {
  if (value === null) {
    return null;
  }

  return Math.abs(value) <= 1.5 ? value * 100 : value;
}

function extractConditionTokens(value: string) {
  const stopWords = new Set([
    "場合",
    "こと",
    "状態",
    "条件",
    "判断",
    "企業",
    "当初",
    "仮説",
  ]);

  return value
    .toLowerCase()
    .split(/[\s、。,.・/／:：;；()（）「」『』]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSigned(value: number) {
  const formatted = formatNumber(value);
  return value > 0 ? `+${formatted}` : formatted;
}

function insufficientAll(reason: string): ThesisGapAnalysisResult[] {
  return definitions.map(({ id, title }) =>
    insufficient(id, title, reason),
  );
}

function insufficient(
  id: string,
  title: string,
  reason: string,
): ThesisGapAnalysisResult {
  return result(id, title, "insufficient_data", reason);
}

function result(
  id: string,
  title: string,
  status: ThesisGapAnalysisStatus,
  reason: string,
): ThesisGapAnalysisResult {
  return { id, title, status, reason };
}
