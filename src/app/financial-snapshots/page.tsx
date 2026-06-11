import type { Metadata } from "next";
import Link from "next/link";
import { createFinancialSnapshot } from "./actions";
import { CollapsibleForm } from "@/components/collapsible-form";
import { DeleteFinancialSnapshotButton } from "@/components/delete-financial-snapshot-button";
import { EmptyState } from "@/components/empty-state";
import { FinancialSnapshotCsvImport } from "@/components/financial-snapshot-csv-import";
import { FormMessage } from "@/components/form-message";
import { PageHeader } from "@/components/page-header";
import {
  financialSnapshotFieldGroups,
  formatDecimal,
  formatPeriodEndDate,
} from "@/lib/financial-snapshot";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Financial Snapshots",
};

type FinancialSnapshotsPageProps = {
  searchParams: Promise<{
    add?: string;
    companyId?: string;
    error?: string;
    success?: string;
  }>;
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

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
  const selectedCompanyId = companies.some(
    (company) => company.id === message.companyId,
  )
    ? message.companyId
    : "";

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

      <CollapsibleForm
        buttonLabel="Add Financial Snapshot"
        title="Financial Snapshotを登録"
        description="金額項目の単位はユーザー入力単位に依存します。"
        defaultOpen={Boolean(
          message.error || selectedCompanyId || message.add === "snapshot",
        )}
      >
        {companies.length === 0 ? (
          <EmptyState
            title="Snapshotを登録するCompanyがありません"
            reason="Financial SnapshotはCompanyに紐づけて保存するため、先にCompany登録が必要です。"
            actionLabel="Add your first company"
            actionHref="/companies?add=company"
            compact
          />
        ) : (
          <form action={createFinancialSnapshot} className="space-y-8">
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
                    defaultValue={selectedCompanyId}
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

            {financialSnapshotFieldGroups.map((group) => (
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
      </CollapsibleForm>

      <CollapsibleForm
        buttonLabel="Import Financial Snapshots from CSV"
        title="CSV Import"
        description="tickerでCompanyを照合し、全行の検証成功後にFinancial Snapshotを一括登録します。"
      >
        <FinancialSnapshotCsvImport />
      </CollapsibleForm>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-950">登録一覧</h2>
          <span className="text-sm text-slate-500">{snapshots.length}件</span>
        </div>

        {snapshots.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Financial Snapshotがまだありません"
              reason={
                companies.length === 0
                  ? "財務推移を記録するには、先にCompanyを登録してください。"
                  : "財務推移とMock Analysisには、Companyごとに2期以上のSnapshotが必要です。"
              }
              actionLabel={
                companies.length === 0
                  ? "Add your first company"
                  : "Add financial snapshot"
              }
              actionHref={
                companies.length === 0
                  ? "/companies?add=company"
                  : "/financial-snapshots?add=snapshot"
              }
            />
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
                          <div className="flex flex-wrap items-center gap-2">
                            <time className="mr-2 text-sm text-slate-500">
                              {formatPeriodEndDate(snapshot.periodEndDate)}
                            </time>
                            <Link
                              href={`/financial-snapshots/${snapshot.id}/edit`}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              Edit
                            </Link>
                            <DeleteFinancialSnapshotButton
                              snapshotId={snapshot.id}
                              label={`${company.ticker} ${snapshot.fiscalYear} ${snapshot.fiscalPeriod}`}
                            />
                          </div>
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
                            {financialSnapshotFieldGroups.flatMap((group) =>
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
