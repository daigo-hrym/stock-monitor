import type { CompanyCardStatKey } from "@/domain/company-card";

export type DictionaryBadgeType = "positive" | "warning" | "neutral";

export type ScoreDictionaryEntry = {
  key: CompanyCardStatKey;
  name: string;
  shortDescription: string;
  whatItMeasures: string;
  analysisIds: string[];
  relatedMetrics: string[];
  positiveSignals: string[];
  warningSignals: string[];
  insufficientDataExamples: string[];
};

export type BadgeDictionaryEntry = {
  id: string;
  name: string;
  type: DictionaryBadgeType;
  description: string;
  whenItAppears: string;
  relatedMetrics: string[];
  nextCheck: string;
};

export const financialAnalysisLabels: Record<string, string> = {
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

export const scoreDictionary: ScoreDictionaryEntry[] = [
  {
    key: "growth",
    name: "Growth",
    shortDescription: "売上成長とEPS・株価の整合性を確認します。",
    whatItMeasures:
      "事業規模の拡大と、1株利益の変化が株価の方向性と整合しているかを見ます。",
    analysisIds: ["revenue_trend", "eps_stock_alignment"],
    relatedMetrics: ["revenue", "eps", "stockPrice"],
    positiveSignals: [
      "revenueが増加傾向",
      "EPSとstockPriceが同じ方向へ改善",
    ],
    warningSignals: [
      "revenueが減少傾向",
      "EPS低下に対してstockPriceだけが上昇",
    ],
    insufficientDataExamples: [
      "比較可能なFinancial Snapshotが2期未満",
      "epsまたはstockPriceが未入力",
    ],
  },
  {
    key: "profitability",
    name: "Profitability",
    shortDescription: "利益成長、利益率、資産効率を確認します。",
    whatItMeasures:
      "営業利益の成長、売上から利益を生む力、総資産を使う効率をまとめて見ます。",
    analysisIds: [
      "operating_profit_trend",
      "operating_margin_trend",
      "roa_trend",
    ],
    relatedMetrics: ["operatingProfit", "operatingMargin", "roa"],
    positiveSignals: [
      "operatingProfitが増加傾向",
      "operatingMarginまたはroaが改善",
    ],
    warningSignals: [
      "operatingProfitが減少傾向",
      "operatingMarginまたはroaが悪化",
    ],
    insufficientDataExamples: [
      "比較可能なFinancial Snapshotが2期未満",
      "利益率またはROAが未入力",
    ],
  },
  {
    key: "cashPower",
    name: "Cash Power",
    shortDescription: "利益の現金化とFCFの安定性を確認します。",
    whatItMeasures:
      "会計上の利益が営業Cash Flowを伴っているか、投資後の余剰Cash Flowが安定しているかを見ます。",
    analysisIds: ["profit_cash_flow_alignment", "free_cash_flow"],
    relatedMetrics: [
      "operatingProfit",
      "operatingCashFlow",
      "freeCashFlow",
    ],
    positiveSignals: [
      "operatingProfitとoperatingCashFlowがともにプラス",
      "freeCashFlowが継続してプラス",
    ],
    warningSignals: [
      "利益がプラスでもoperatingCashFlowがマイナス",
      "最新freeCashFlowがマイナス",
    ],
    insufficientDataExamples: [
      "operatingCashFlowまたはfreeCashFlowが未入力",
      "比較可能な期間が不足",
    ],
  },
  {
    key: "safety",
    name: "Safety",
    shortDescription: "財務安全性と運転資本の悪化兆候を確認します。",
    whatItMeasures:
      "負債と自己資本のバランスに加え、売掛金や在庫が売上以上の速度で増えていないかを見ます。",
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
    positiveSignals: [
      "debtRatioが低くequityRatioが十分",
      "売掛金・在庫の売上比率が安定または低下",
    ],
    warningSignals: [
      "debtRatioが高い、またはequityRatioが低い",
      "売掛金・在庫の売上比率が上昇",
    ],
    insufficientDataExamples: [
      "debtRatioまたはequityRatioが未入力",
      "運転資本比率を比較できる期間が不足",
    ],
  },
  {
    key: "shareholderReturn",
    name: "Shareholder Return",
    shortDescription: "配当、自社株買い、株式数の変化を確認します。",
    whatItMeasures:
      "配当の持続可能性、自社株買いの実施、発行済株式数の希薄化または減少を見ます。",
    analysisIds: ["payout_ratio", "buybacks", "shares_outstanding"],
    relatedMetrics: [
      "dividendPerShare",
      "payoutRatio",
      "buybackAmount",
      "buybackShares",
      "sharesOutstanding",
    ],
    positiveSignals: [
      "payoutRatioが過剰ではない",
      "自社株買いがある、またはsharesOutstandingが減少",
    ],
    warningSignals: [
      "payoutRatioが100%を超える",
      "sharesOutstandingが増加傾向",
    ],
    insufficientDataExamples: [
      "payoutRatioが未入力",
      "sharesOutstandingを比較できる期間が不足",
    ],
  },
  {
    key: "valuation",
    name: "Valuation",
    shortDescription: "PER・PBRとEPS・株価の関係を確認します。",
    whatItMeasures:
      "利益・純資産に対する市場評価の変化と、EPSに対して株価上昇が先行していないかを見ます。",
    analysisIds: ["valuation_multiples", "eps_stock_alignment"],
    relatedMetrics: ["per", "pbr", "eps", "stockPrice"],
    positiveSignals: [
      "PERとPBRが低下し評価過熱が縮小",
      "EPSとstockPriceの方向性が整合",
    ],
    warningSignals: [
      "PERとPBRがともに上昇",
      "EPS低下に対してstockPriceが上昇",
    ],
    insufficientDataExamples: [
      "perまたはpbrが未入力",
      "EPSと株価を比較できる期間が不足",
    ],
  },
  {
    key: "quality",
    name: "Quality",
    shortDescription: "収益性、Cash Power、安全性を総合します。",
    whatItMeasures:
      "Profitability、Cash Power、Safetyの3スコアを単純平均した総合的な事業品質の可視化です。",
    analysisIds: [],
    relatedMetrics: [
      "operatingMargin",
      "roa",
      "operatingCashFlow",
      "freeCashFlow",
      "debtRatio",
      "equityRatio",
    ],
    positiveSignals: [
      "収益性、Cash創出力、財務安全性がそろって高い",
      "構成する3スコアに大きな弱点がない",
    ],
    warningSignals: [
      "Profitability、Cash Power、Safetyのいずれかが低い",
      "利益とCash Flowまたは財務安全性に不整合がある",
    ],
    insufficientDataExamples: [
      "構成する3スコアのデータが不足",
      "Financial Snapshotが2期未満",
    ],
  },
  {
    key: "momentum",
    name: "Momentum",
    shortDescription: "売上・利益・EPSと株価の方向性を確認します。",
    whatItMeasures:
      "売上と営業利益の業績方向に、EPSと株価の動きが伴っているかを見ます。",
    analysisIds: [
      "revenue_trend",
      "operating_profit_trend",
      "eps_stock_alignment",
    ],
    relatedMetrics: ["revenue", "operatingProfit", "eps", "stockPrice"],
    positiveSignals: [
      "revenueとoperatingProfitが増加傾向",
      "EPSとstockPriceが同じ方向へ改善",
    ],
    warningSignals: [
      "revenueまたはoperatingProfitが減少",
      "EPSとstockPriceの方向が不整合",
    ],
    insufficientDataExamples: [
      "比較可能なFinancial Snapshotが2期未満",
      "revenue、operatingProfit、eps、stockPriceの一部が未入力",
    ],
  },
];

export const badgeDictionary: BadgeDictionaryEntry[] = [
  {
    id: "cash-engine",
    name: "Cash Engine",
    type: "positive",
    description: "FCFの安定性を示すBadgeです。",
    whenItAppears: "確認できる期間のfreeCashFlowがすべてプラスのとき。",
    relatedMetrics: ["freeCashFlow"],
    nextCheck:
      "FCFの源泉が継続的な営業Cash Flowか、一時的な投資縮小ではないか確認します。",
  },
  {
    id: "margin-climber",
    name: "Margin Climber",
    type: "positive",
    description: "営業利益率の改善傾向を示すBadgeです。",
    whenItAppears: "operatingMarginが比較期間で改善傾向のとき。",
    relatedMetrics: ["operatingMargin", "operatingProfit", "revenue"],
    nextCheck:
      "値上げ、製品構成、コスト削減など、利益率改善の再現性を確認します。",
  },
  {
    id: "dividend-knight",
    name: "Dividend Knight",
    type: "positive",
    description: "配当実績と配当性向の健全性を示すBadgeです。",
    whenItAppears:
      "最新dividendPerShareがプラスで、payoutRatioが過剰ではないとき。",
    relatedMetrics: ["dividendPerShare", "payoutRatio", "freeCashFlow"],
    nextCheck:
      "配当がFCFで賄われているか、将来の投資余力を圧迫していないか確認します。",
  },
  {
    id: "balance-shield",
    name: "Balance Shield",
    type: "positive",
    description: "負債比率と自己資本比率による財務安全性を示すBadgeです。",
    whenItAppears: "debtRatioが60%以下かつequityRatioが40%以上のとき。",
    relatedMetrics: ["debtRatio", "equityRatio"],
    nextCheck:
      "業種特性と有利子負債の返済期限を踏まえ、基準値だけでなく負債の質を確認します。",
  },
  {
    id: "eps-booster",
    name: "EPS Booster",
    type: "positive",
    description: "EPS改善または発行済株式数の減少を示すBadgeです。",
    whenItAppears:
      "EPSと株価の方向性が整合するか、sharesOutstandingが減少傾向のとき。",
    relatedMetrics: ["eps", "stockPrice", "sharesOutstanding"],
    nextCheck:
      "EPS改善が純利益成長によるものか、自社株買いによる分母減少かを切り分けます。",
  },
  {
    id: "receivable-watch",
    name: "Receivable Watch",
    type: "warning",
    description: "売掛金の増加ペースを確認するための注意Badgeです。",
    whenItAppears: "accountsReceivableSalesRatioが悪化傾向のとき。",
    relatedMetrics: [
      "accountsReceivable",
      "accountsReceivableSalesRatio",
      "revenue",
    ],
    nextCheck:
      "回収期間、顧客構成、売上認識、貸倒リスクに変化がないか確認します。",
  },
  {
    id: "inventory-watch",
    name: "Inventory Watch",
    type: "warning",
    description: "在庫の増加ペースを確認するための注意Badgeです。",
    whenItAppears: "inventorySalesRatioが悪化傾向のとき。",
    relatedMetrics: ["inventory", "inventorySalesRatio", "revenue"],
    nextCheck:
      "需要鈍化、製品陳腐化、先行生産、原材料確保のどれが要因か確認します。",
  },
  {
    id: "valuation-heat",
    name: "Valuation Heat",
    type: "warning",
    description: "PER・PBRの上昇による評価過熱を確認するBadgeです。",
    whenItAppears:
      "Mock Financial AnalysisまたはGap AnalysisでPER / PBRの上昇が検知されたとき。",
    relatedMetrics: ["per", "pbr", "eps", "stockPrice"],
    nextCheck:
      "株価上昇を利益成長が裏付けているか、期待先行になっていないか確認します。",
  },
  {
    id: "thesis-break-alert",
    name: "Thesis Break Alert",
    type: "warning",
    description: "投資仮説との重大なギャップを確認するBadgeです。",
    whenItAppears: "Mock Gap Analysisの総合statusがwarningのとき。",
    relatedMetrics: [
      "price_change",
      "valuation_change",
      "profitability_direction",
      "free_cash_flow",
      "working_capital",
      "payout_ratio",
      "thesis_break_signals",
    ],
    nextCheck:
      "warningになったGap項目とthesisBreakConditionを読み直し、人間が仮説継続可否を判断します。",
  },
];

export const scoreDictionaryByKey = Object.fromEntries(
  scoreDictionary.map((entry) => [entry.key, entry]),
) as Record<CompanyCardStatKey, ScoreDictionaryEntry>;

export const badgeDictionaryById = Object.fromEntries(
  badgeDictionary.map((entry) => [entry.id, entry]),
) as Record<string, BadgeDictionaryEntry>;
