import type { FinancialSnapshot } from "@/generated/prisma/client";

export type FinancialAnalysisStatus =
  | "positive"
  | "neutral"
  | "warning"
  | "insufficient_data";

export type FinancialAnalysisResult = {
  id: string;
  title: string;
  status: FinancialAnalysisStatus;
  reason: string;
};

type DecimalLike = {
  toString(): string;
};

type NumericSnapshotField = {
  [Key in keyof FinancialSnapshot]: FinancialSnapshot[Key] extends
    | DecimalLike
    | null
    ? Key
    : never;
}[keyof FinancialSnapshot];

type Trend = "up" | "flat" | "down";

const INSUFFICIENT_REASON = "比較に必要な2期分のデータがありません。";

export function decimalToNumber(
  value: DecimalLike | number | string | null | undefined,
) {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

export function analyzeFinancialSnapshots(
  inputSnapshots: FinancialSnapshot[],
): FinancialAnalysisResult[] {
  const snapshots = [...inputSnapshots].sort(
    (left, right) =>
      left.periodEndDate.getTime() - right.periodEndDate.getTime(),
  );

  if (snapshots.length < 2) {
    return analysisDefinitions.map(({ id, title }) => ({
      id,
      title,
      status: "insufficient_data",
      reason: "Financial Snapshotが2期以上必要です。",
    }));
  }

  return [
    analyzeSimpleTrend(
      snapshots,
      "revenue",
      "revenue_trend",
      "売上の増減傾向",
      "売上",
    ),
    analyzeSimpleTrend(
      snapshots,
      "operatingProfit",
      "operating_profit_trend",
      "営業利益の増減傾向",
      "営業利益",
    ),
    analyzeSimpleTrend(
      snapshots,
      "operatingMargin",
      "operating_margin_trend",
      "営業利益率の改善・悪化",
      "営業利益率",
    ),
    analyzeSimpleTrend(
      snapshots,
      "roa",
      "roa_trend",
      "ROAの改善・悪化",
      "ROA",
    ),
    analyzeEpsAndStockPrice(snapshots),
    analyzeValuationMultiples(snapshots),
    analyzeOperatingProfitAndCashFlow(snapshots),
    analyzeFreeCashFlow(snapshots),
    analyzeFinancingCashFlow(snapshots),
    analyzePayoutRatio(snapshots),
    analyzeFinancialSafety(snapshots),
    analyzeRatioTrend(
      snapshots,
      "accountsReceivableSalesRatio",
      "accounts_receivable_ratio",
      "売掛金売上比率",
    ),
    analyzeRatioTrend(
      snapshots,
      "inventorySalesRatio",
      "inventory_ratio",
      "棚卸資産売上比率",
    ),
    analyzeBuybacks(snapshots),
    analyzeSharesOutstanding(snapshots),
  ];
}

const analysisDefinitions = [
  { id: "revenue_trend", title: "売上の増減傾向" },
  { id: "operating_profit_trend", title: "営業利益の増減傾向" },
  { id: "operating_margin_trend", title: "営業利益率の改善・悪化" },
  { id: "roa_trend", title: "ROAの改善・悪化" },
  { id: "eps_stock_alignment", title: "EPS成長と株価上昇の整合性" },
  { id: "valuation_multiples", title: "PER / PBRの変化" },
  { id: "profit_cash_flow_alignment", title: "営業利益と営業CFの整合性" },
  { id: "free_cash_flow", title: "FCFの安定性" },
  { id: "financing_cash_flow", title: "財務CFの方向性" },
  { id: "payout_ratio", title: "配当性向" },
  { id: "financial_safety", title: "財務安全性" },
  { id: "accounts_receivable_ratio", title: "売掛金売上比率" },
  { id: "inventory_ratio", title: "棚卸資産売上比率" },
  { id: "buybacks", title: "自社株買い" },
  { id: "shares_outstanding", title: "発行済株式数" },
] as const;

function getValues(
  snapshots: FinancialSnapshot[],
  field: NumericSnapshotField,
) {
  return snapshots
    .map((snapshot) => decimalToNumber(snapshot[field] as DecimalLike | null))
    .filter((value): value is number => value !== null);
}

function getTrend(values: number[]): Trend {
  const first = values[0];
  const latest = values.at(-1);

  if (first === undefined || latest === undefined) {
    return "flat";
  }

  const tolerance = Math.max(Math.abs(first) * 0.01, 0.000001);
  const difference = latest - first;

  if (difference > tolerance) {
    return "up";
  }

  if (difference < -tolerance) {
    return "down";
  }

  return "flat";
}

function describeChange(values: number[]) {
  return `${formatNumber(values[0])} → ${formatNumber(values.at(-1))}`;
}

function analyzeSimpleTrend(
  snapshots: FinancialSnapshot[],
  field: NumericSnapshotField,
  id: string,
  title: string,
  subject: string,
): FinancialAnalysisResult {
  const values = getValues(snapshots, field);
  if (values.length < 2) {
    return insufficient(id, title);
  }

  const trend = getTrend(values);
  if (trend === "up") {
    return result(id, title, "positive", `${subject}は増加・改善傾向です（${describeChange(values)}）。`);
  }

  if (trend === "down") {
    return result(id, title, "warning", `${subject}は減少・悪化傾向です（${describeChange(values)}）。`);
  }

  return result(id, title, "neutral", `${subject}は概ね横ばいです（${describeChange(values)}）。`);
}

function analyzeEpsAndStockPrice(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "eps_stock_alignment";
  const title = "EPS成長と株価上昇の整合性";
  const eps = getValues(snapshots, "eps");
  const stockPrice = getValues(snapshots, "stockPrice");

  if (eps.length < 2 || stockPrice.length < 2) {
    return insufficient(id, title);
  }

  const epsTrend = getTrend(eps);
  const priceTrend = getTrend(stockPrice);
  const reason = `EPS ${describeChange(eps)}、株価 ${describeChange(stockPrice)}。`;

  if (epsTrend === priceTrend && epsTrend !== "flat") {
    return result(id, title, "positive", `増減方向が一致しています。${reason}`);
  }

  if (epsTrend === "down" && priceTrend === "up") {
    return result(id, title, "warning", `EPS低下に対して株価が上昇しています。${reason}`);
  }

  return result(id, title, "neutral", `EPSと株価の方向は完全には一致していません。${reason}`);
}

function analyzeValuationMultiples(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "valuation_multiples";
  const title = "PER / PBRの変化";
  const per = getValues(snapshots, "per");
  const pbr = getValues(snapshots, "pbr");

  if (per.length < 2 || pbr.length < 2) {
    return insufficient(id, title);
  }

  const perTrend = getTrend(per);
  const pbrTrend = getTrend(pbr);
  const reason = `PER ${describeChange(per)}、PBR ${describeChange(pbr)}。`;

  if (perTrend === "down" && pbrTrend === "down") {
    return result(id, title, "positive", `両倍率が低下し、割高感は縮小しています。${reason}`);
  }

  if (perTrend === "up" && pbrTrend === "up") {
    return result(id, title, "warning", `両倍率が上昇し、評価水準が切り上がっています。${reason}`);
  }

  return result(id, title, "neutral", `倍率の方向は混在または横ばいです。${reason}`);
}

function analyzeOperatingProfitAndCashFlow(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "profit_cash_flow_alignment";
  const title = "営業利益と営業CFの整合性";
  const profit = getValues(snapshots, "operatingProfit");
  const cashFlow = getValues(snapshots, "operatingCashFlow");

  if (profit.length < 2 || cashFlow.length < 2) {
    return insufficient(id, title);
  }

  const latestProfit = profit.at(-1) ?? 0;
  const latestCashFlow = cashFlow.at(-1) ?? 0;
  const trendsMatch = getTrend(profit) === getTrend(cashFlow);
  const reason = `営業利益 ${describeChange(profit)}、営業CF ${describeChange(cashFlow)}。`;

  if (latestProfit > 0 && latestCashFlow > 0 && trendsMatch) {
    return result(id, title, "positive", `利益とキャッシュ創出の方向が整合しています。${reason}`);
  }

  if (latestProfit > 0 && latestCashFlow <= 0) {
    return result(id, title, "warning", `営業利益はプラスですが営業CFが非プラスです。${reason}`);
  }

  if (!trendsMatch) {
    return result(id, title, "warning", `営業利益と営業CFの推移方向が異なります。${reason}`);
  }

  return result(id, title, "neutral", `方向は整合していますが、最新値の収益・CF水準に注意が必要です。${reason}`);
}

function analyzeFreeCashFlow(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "free_cash_flow";
  const title = "FCFの安定性";
  const values = getValues(snapshots, "freeCashFlow");

  if (values.length < 2) {
    return insufficient(id, title);
  }

  if (values.every((value) => value > 0)) {
    return result(id, title, "positive", `確認できる${values.length}期すべてでFCFがプラスです。`);
  }

  if ((values.at(-1) ?? 0) < 0) {
    return result(id, title, "warning", `最新期のFCFがマイナスです（${describeChange(values)}）。`);
  }

  return result(id, title, "neutral", `FCFはプラスとマイナスが混在しています（${describeChange(values)}）。`);
}

function analyzeFinancingCashFlow(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "financing_cash_flow";
  const title = "財務CFの方向性";
  const financingCashFlow = getValues(snapshots, "financingCashFlow");

  if (financingCashFlow.length < 2) {
    return insufficient(id, title);
  }

  const latestSnapshot = snapshots.at(-1);
  const latest = financingCashFlow.at(-1) ?? 0;
  const dividend = decimalToNumber(latestSnapshot?.dividendPerShare) ?? 0;
  const buyback = decimalToNumber(latestSnapshot?.buybackAmount) ?? 0;

  if (latest > 0) {
    return result(
      id,
      title,
      "warning",
      "最新期の財務CFはプラスで、借入・増資など外部資金への依存可能性があります。内訳データがないため手段の特定はできません。",
    );
  }

  if (latest < 0 && (dividend > 0 || buyback > 0)) {
    return result(
      id,
      title,
      "positive",
      "最新期の財務CFはマイナスで、配当または自社株買いも確認できるため株主還元寄りです。",
    );
  }

  return result(
    id,
    title,
    "neutral",
    "最新期の財務CFは非プラスですが、借入返済と株主還元の内訳は現在のデータだけでは判別できません。",
  );
}

function analyzePayoutRatio(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "payout_ratio";
  const title = "配当性向";
  const values = getValues(snapshots, "payoutRatio");

  if (values.length < 2) {
    return insufficient(id, title);
  }

  const latest = normalizePercentage(values.at(-1) ?? 0);
  if (latest <= 60) {
    return result(id, title, "positive", `最新の配当性向は${formatNumber(latest)}%で、過剰な水準ではありません。`);
  }

  if (latest <= 100) {
    return result(id, title, "neutral", `最新の配当性向は${formatNumber(latest)}%で、高めの水準です。`);
  }

  return result(id, title, "warning", `最新の配当性向は${formatNumber(latest)}%で、100%を超えています。`);
}

function analyzeFinancialSafety(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "financial_safety";
  const title = "財務安全性";
  const debtRatio = getValues(snapshots, "debtRatio");
  const equityRatio = getValues(snapshots, "equityRatio");

  if (debtRatio.length < 2 || equityRatio.length < 2) {
    return insufficient(id, title);
  }

  const debt = normalizePercentage(debtRatio.at(-1) ?? 0);
  const equity = normalizePercentage(equityRatio.at(-1) ?? 0);
  const reason = `最新の負債比率は${formatNumber(debt)}%、自己資本比率は${formatNumber(equity)}%です。`;

  if (debt <= 60 && equity >= 40) {
    return result(id, title, "positive", `一定の財務安全性があります。${reason}`);
  }

  if (debt > 80 || equity < 20) {
    return result(id, title, "warning", `財務安全性に注意が必要です。${reason}`);
  }

  return result(id, title, "neutral", `中間的な水準です。${reason}`);
}

function analyzeRatioTrend(
  snapshots: FinancialSnapshot[],
  field: NumericSnapshotField,
  id: string,
  title: string,
): FinancialAnalysisResult {
  const values = getValues(snapshots, field);
  if (values.length < 2) {
    return insufficient(id, title);
  }

  const first = normalizePercentage(values[0]);
  const latest = normalizePercentage(values.at(-1) ?? 0);
  const threshold = Math.max(Math.abs(first) * 0.1, 0.1);
  const difference = latest - first;
  const reason = `${formatNumber(first)}% → ${formatNumber(latest)}%。`;

  if (difference > threshold) {
    return result(id, title, "warning", `比率が10%以上上昇しています。${reason}`);
  }

  if (difference < -threshold) {
    return result(id, title, "positive", `比率は低下しています。${reason}`);
  }

  return result(id, title, "neutral", `比率は概ね横ばいです。${reason}`);
}

function analyzeBuybacks(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "buybacks";
  const title = "自社株買い";
  const amounts = getValues(snapshots, "buybackAmount");
  const shares = getValues(snapshots, "buybackShares");

  if (amounts.length === 0 && shares.length === 0) {
    return insufficient(id, title);
  }

  if (
    amounts.some((value) => value > 0) ||
    shares.some((value) => value > 0)
  ) {
    return result(id, title, "positive", "登録期間内に自社株買いの金額または株数が確認できます。");
  }

  return result(id, title, "neutral", "登録期間内に自社株買いは確認できません。");
}

function analyzeSharesOutstanding(
  snapshots: FinancialSnapshot[],
): FinancialAnalysisResult {
  const id = "shares_outstanding";
  const title = "発行済株式数";
  const values = getValues(snapshots, "sharesOutstanding");

  if (values.length < 2) {
    return insufficient(id, title);
  }

  const trend = getTrend(values);
  if (trend === "down") {
    return result(id, title, "positive", `発行済株式数は減少しています（${describeChange(values)}）。`);
  }

  if (trend === "up") {
    return result(id, title, "warning", `発行済株式数は増加しています（${describeChange(values)}）。`);
  }

  return result(id, title, "neutral", `発行済株式数は概ね横ばいです（${describeChange(values)}）。`);
}

function normalizePercentage(value: number) {
  return Math.abs(value) <= 1.5 ? value * 100 : value;
}

function formatNumber(value: number | undefined) {
  if (value === undefined) {
    return "No data";
  }

  return new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 2,
  }).format(value);
}

function insufficient(id: string, title: string): FinancialAnalysisResult {
  return result(id, title, "insufficient_data", INSUFFICIENT_REASON);
}

function result(
  id: string,
  title: string,
  status: FinancialAnalysisStatus,
  reason: string,
): FinancialAnalysisResult {
  return { id, title, status, reason };
}
