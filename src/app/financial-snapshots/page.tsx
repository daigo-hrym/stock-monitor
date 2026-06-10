import type { Metadata } from "next";
import { createFinancialSnapshot } from "./actions";
import { FormMessage } from "@/components/form-message";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Financial Snapshots",
};

type FinancialSnapshotsPageProps = {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

type NumericField = {
  name: string;
  label: string;
  placeholder?: string;
};

const fieldGroups: Array<{ title: string; fields: NumericField[] }> = [
  {
    title: "PL / 収益性",
    fields: [
      { name: "revenue", label: "Revenue" },
      { name: "operatingProfit", label: "Operating Profit" },
      { name: "operatingMargin", label: "Operating Margin" },
      { name: "roa", label: "ROA" },
    ],
  },
  {
    title: "株式・バリュエーション",
    fields: [
      { name: "stockPrice", label: "Stock Price" },
      { name: "sharesOutstanding", label: "Shares Outstanding" },
      { name: "eps", label: "EPS" },
      { name: "per", label: "PER" },
      { name: "pbr", label: "PBR" },
    ],
  },
  {
    title: "CF",
    fields: [
      { name: "operatingCashFlow", label: "Operating Cash Flow" },
      { name: "investingCashFlow", label: "Investing Cash Flow" },
      { name: "freeCashFlow", label: "Free Cash Flow" },
      { name: "financingCashFlow", label: "Financing Cash Flow" },
    ],
  },
  {
    title: "還元",
    fields: [
      { name: "dividendPerShare", label: "Dividend Per Share" },
      { name: "payoutRatio", label: "Payout Ratio" },
    ],
  },
  {
    title: "財務安全性",
    fields: [
      { name: "debtRatio", label: "Debt Ratio" },
      { name: "equityRatio", label: "Equity Ratio" },
    ],
  },
  {
    title: "運転資本",
    fields: [
      { name: "accountsReceivable", label: "Accounts Receivable" },
      {
        name: "accountsReceivableSalesRatio",
        label: "Accounts Receivable / Sales",
      },
      { name: "inventory", label: "Inventory" },
      { name: "inventorySalesRatio", label: "Inventory / Sales" },
    ],
  },
  {
    title: "自社株買い",
    fields: [
      { name: "buybackAmount", label: "Buyback Amount" },
      { name: "buybackShares", label: "Buyback Shares" },
    ],
  },
];

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

function formatDecimal(value: { toString(): string } | null) {
  return value?.toString() ?? "—";
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

export default async function FinancialSnapshotsPage({
  searchParams,
}: FinancialSnapshotsPageProps) {
  const [companies, snapshots, message] = await Promise.all([
    prisma.company.findMany({
      orderBy: [{ name: "asc" }, { ticker: "asc" }],
      select: {
        id: true,
        name: true,
        ticker: true,
        exchange: true,
        currency: true,
      },
    }),
    prisma.financialSnapshot.findMany({
      include: {
        company: {
          select: {
            id: true,
            name: true,
            ticker: true,
            exchange: true,
            currency: true,
          },
        },
      },
      orderBy: [
        { company: { name: "asc" } },
        { periodEndDate: "desc" },
        { fiscalYear: "desc" },
      ],
    }),
    searchParams,
  ]);

  const snapshotsByCompany = Map.groupBy(
    snapshots,
    (snapshot) => snapshot.company.id,
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Financial Snapshots"
        description="銘柄ごとの財務指標を決算期単位で記録し、推移比較と仮説ギャップ分析の基礎データにします。"
      />

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        金額項目の単位はユーザー入力単位に依存します。同一企業・比較期間では同じ単位を使用してください。
      </div>

      <FormMessage error={message.error} success={message.success} />

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">
          Financial Snapshotを登録
        </h2>

        {companies.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            先にCompaniesページで会社を登録してください。
          </p>
        ) : (
          <form action={createFinancialSnapshot} className="mt-6 space-y-8">
            <fieldset>
              <legend className="text-sm font-semibold text-slate-950">
                基本情報
              </legend>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <label className="text-sm font-medium text-slate-700">
                  Company
                  <select
                    className={inputClassName}
                    name="companyId"
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>
                      会社を選択
                    </option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.ticker} / {company.name} ({company.exchange})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700">
                  fiscalYear
                  <input
                    className={inputClassName}
                    name="fiscalYear"
                    type="number"
                    min={1900}
                    max={2200}
                    placeholder="2026"
                    required
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  fiscalPeriod
                  <input
                    className={inputClassName}
                    name="fiscalPeriod"
                    placeholder="FY / Q1 / Q2"
                    maxLength={20}
                    required
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  periodEndDate
                  <input
                    className={inputClassName}
                    name="periodEndDate"
                    type="date"
                    required
                  />
                </label>
              </div>
            </fieldset>

            {fieldGroups.map((group) => (
              <fieldset key={group.title}>
                <legend className="text-sm font-semibold text-slate-950">
                  {group.title}
                </legend>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {group.fields.map((field) => (
                    <label
                      key={field.name}
                      className="text-sm font-medium text-slate-700"
                    >
                      {field.label}
                      <input
                        className={inputClassName}
                        name={field.name}
                        type="number"
                        step="any"
                        placeholder={field.placeholder}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              登録する
            </button>
          </form>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-950">登録一覧</h2>
          <span className="text-sm text-slate-500">{snapshots.length}件</span>
        </div>

        {snapshots.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
            Financial Snapshotはまだありません。
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {companies
              .filter((company) => snapshotsByCompany.has(company.id))
              .map((company) => (
                <section
                  key={company.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <header className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                    <h3 className="font-semibold text-slate-950">
                      {company.ticker} / {company.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {company.exchange} · 基準通貨 {company.currency}
                    </p>
                  </header>
                  <div className="divide-y divide-slate-200">
                    {snapshotsByCompany.get(company.id)?.map((snapshot) => (
                      <article key={snapshot.id} className="p-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-3">
                          <h4 className="font-semibold text-slate-900">
                            {snapshot.fiscalYear} {snapshot.fiscalPeriod}
                          </h4>
                          <time className="text-sm text-slate-500">
                            {formatDate(snapshot.periodEndDate)}
                          </time>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                          <table className="min-w-[720px] text-left text-sm">
                            <thead className="text-xs text-slate-500">
                              <tr>
                                <th className="pb-2 pr-6">Revenue</th>
                                <th className="pb-2 pr-6">Operating Profit</th>
                                <th className="pb-2 pr-6">Margin</th>
                                <th className="pb-2 pr-6">ROA</th>
                                <th className="pb-2 pr-6">EPS</th>
                                <th className="pb-2">Free CF</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="font-medium text-slate-800">
                                <td className="pr-6">
                                  {formatDecimal(snapshot.revenue)}
                                </td>
                                <td className="pr-6">
                                  {formatDecimal(snapshot.operatingProfit)}
                                </td>
                                <td className="pr-6">
                                  {formatDecimal(snapshot.operatingMargin)}
                                </td>
                                <td className="pr-6">
                                  {formatDecimal(snapshot.roa)}
                                </td>
                                <td className="pr-6">
                                  {formatDecimal(snapshot.eps)}
                                </td>
                                <td>
                                  {formatDecimal(snapshot.freeCashFlow)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <details className="mt-5">
                          <summary className="cursor-pointer text-sm font-medium text-cyan-700">
                            全指標を表示
                          </summary>
                          <dl className="mt-4 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
                            {fieldGroups.flatMap((group) =>
                              group.fields.map((field) => (
                                <div key={field.name}>
                                  <dt className="text-slate-500">
                                    {field.label}
                                  </dt>
                                  <dd className="mt-1 font-medium text-slate-900">
                                    {formatDecimal(
                                      snapshot[
                                        field.name as keyof typeof snapshot
                                      ] as { toString(): string } | null,
                                    )}
                                  </dd>
                                </div>
                              )),
                            )}
                          </dl>
                        </details>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
