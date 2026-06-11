export const financialSnapshotDecimalFields = [
  "revenue",
  "operatingProfit",
  "operatingMargin",
  "roa",
  "stockPrice",
  "sharesOutstanding",
  "eps",
  "per",
  "pbr",
  "operatingCashFlow",
  "investingCashFlow",
  "freeCashFlow",
  "financingCashFlow",
  "dividendPerShare",
  "payoutRatio",
  "debtRatio",
  "equityRatio",
  "accountsReceivable",
  "accountsReceivableSalesRatio",
  "inventory",
  "inventorySalesRatio",
  "buybackAmount",
  "buybackShares",
] as const;

export const financialSnapshotFieldGroups = [
  {
    title: "PL / 収益性",
    fields: [
      { name: "revenue", label: "revenue" },
      { name: "operatingProfit", label: "operatingProfit" },
      { name: "operatingMargin", label: "operatingMargin" },
      { name: "roa", label: "roa" },
    ],
  },
  {
    title: "株式・バリュエーション",
    fields: [
      { name: "stockPrice", label: "stockPrice" },
      { name: "sharesOutstanding", label: "sharesOutstanding" },
      { name: "eps", label: "eps" },
      { name: "per", label: "per" },
      { name: "pbr", label: "pbr" },
    ],
  },
  {
    title: "CF",
    fields: [
      { name: "operatingCashFlow", label: "operatingCashFlow" },
      { name: "investingCashFlow", label: "investingCashFlow" },
      { name: "freeCashFlow", label: "freeCashFlow" },
      { name: "financingCashFlow", label: "financingCashFlow" },
    ],
  },
  {
    title: "還元",
    fields: [
      { name: "dividendPerShare", label: "dividendPerShare" },
      { name: "payoutRatio", label: "payoutRatio" },
    ],
  },
  {
    title: "財務安全性",
    fields: [
      { name: "debtRatio", label: "debtRatio" },
      { name: "equityRatio", label: "equityRatio" },
    ],
  },
  {
    title: "運転資本",
    fields: [
      { name: "accountsReceivable", label: "accountsReceivable" },
      {
        name: "accountsReceivableSalesRatio",
        label: "accountsReceivableSalesRatio",
      },
      { name: "inventory", label: "inventory" },
      { name: "inventorySalesRatio", label: "inventorySalesRatio" },
    ],
  },
  {
    title: "自社株買い",
    fields: [
      { name: "buybackAmount", label: "buybackAmount" },
      { name: "buybackShares", label: "buybackShares" },
    ],
  },
] as const;

export function formatDecimal(
  value: { toString(): string } | null | undefined,
  fallback = "No data",
) {
  return value?.toString() ?? fallback;
}

export function formatPeriodEndDate(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}
