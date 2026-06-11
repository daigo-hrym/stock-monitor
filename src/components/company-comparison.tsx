"use client";

import { useMemo, useState } from "react";
import {
  buildComparisonSummary,
  comparisonMetrics,
  getBestCompanyIds,
  getBestStatCompanyIds,
  type ComparisonCompany,
} from "@/domain/company-comparison";

type CompanyComparisonProps = {
  companies: ComparisonCompany[];
};

const maximumCompanies = 5;

export function CompanyComparison({ companies }: CompanyComparisonProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    companies.slice(0, Math.min(2, companies.length)).map((item) => item.companyId),
  );
  const selectedCompanies = useMemo(
    () =>
      selectedIds.flatMap((id) => {
        const company = companies.find((item) => item.companyId === id);
        return company ? [company] : [];
      }),
    [companies, selectedIds],
  );
  const summary = useMemo(
    () => buildComparisonSummary(selectedCompanies),
    [selectedCompanies],
  );

  function toggleCompany(companyId: string, checked: boolean) {
    setSelectedIds((current) => {
      if (!checked) {
        return current.filter((id) => id !== companyId);
      }

      if (current.length >= maximumCompanies) {
        return current;
      }

      return [...current, companyId];
    });
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Select Companies
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              2社から{maximumCompanies}社を選択して比較します。
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">
              {selectedIds.length} / {maximumCompanies} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              disabled={selectedIds.length === 0}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {companies.map((company) => {
            const checked = selectedIds.includes(company.companyId);
            const disabled = !checked && selectedIds.length >= maximumCompanies;

            return (
              <label
                key={company.companyId}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                  checked
                    ? "border-cyan-300 bg-cyan-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={(event) =>
                    toggleCompany(company.companyId, event.target.checked)
                  }
                  className="mt-0.5 h-4 w-4 accent-cyan-700"
                />
                <span>
                  <span className="block font-mono text-xs text-slate-500">
                    {company.ticker} / {company.market}
                  </span>
                  <span className="mt-1 block font-semibold text-slate-950">
                    {company.companyName}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {company.industry}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {selectedCompanies.length < 2 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8">
          <h2 className="font-semibold text-slate-950">
            比較するCompanyを2社以上選択してください
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            最新財務値、直近2期の変化、Company Card statsを横並びで比較します。
          </p>
        </section>
      ) : (
        <>
          <ComparisonSummaryView summary={summary} />
          <FinancialComparisonTable companies={selectedCompanies} />
          <CardStatsComparisonTable companies={selectedCompanies} />
        </>
      )}
    </div>
  );
}

function ComparisonSummaryView({
  summary,
}: {
  summary: ReturnType<typeof buildComparisonSummary>;
}) {
  const summaries = [
    {
      label: "Cash Power leader",
      value: summary.cashPowerLeader ?? "Insufficient data",
    },
    {
      label: "Safety leader",
      value: summary.safetyLeader ?? "Insufficient data",
    },
    {
      label: "Valuation Heat",
      value:
        summary.valuationHeatCompanies.length > 0
          ? summary.valuationHeatCompanies.join(" / ")
          : "None",
    },
    {
      label: "Data insufficient",
      value:
        summary.insufficientDataCompanies.length > 0
          ? summary.insufficientDataCompanies.join(" / ")
          : "None",
    },
  ];

  return (
    <section>
      <h2 className="text-lg font-semibold text-slate-950">
        Comparison Summary
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        既存のルールベース分析を要約した比較補助です。最終判断は人間が行います。
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map((item) => (
          <article
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="font-mono text-xs text-slate-500">{item.label}</p>
            <p className="mt-2 text-sm font-semibold text-slate-950">
              {item.value}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function FinancialComparisonTable({
  companies,
}: {
  companies: ComparisonCompany[];
}) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-slate-950">
        Financial Metrics
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        最新値と、比較可能な場合は前期からの変化率を表示します。
      </p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 min-w-64 border-r border-b border-slate-200 bg-slate-100 px-5 py-4 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                metric
              </th>
              {companies.map((company) => (
                <th
                  key={company.companyId}
                  className="min-w-56 border-b border-slate-200 bg-slate-50 px-5 py-4 text-right"
                >
                  <span className="block font-semibold text-slate-950">
                    {company.ticker} / {company.companyName}
                  </span>
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    latest: {company.latestPeriodLabel ?? "No data"}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparisonMetrics.map((metric) => {
              const bestCompanyIds = getBestCompanyIds(
                companies,
                metric.key,
                metric.preference,
              );

              return (
                <tr key={metric.key}>
                  <th className="sticky left-0 z-10 border-r border-b border-slate-200 bg-white px-5 py-3 text-left font-mono text-xs font-medium text-slate-700">
                    {metric.label}
                  </th>
                  {companies.map((company) => {
                    const value = company.metrics[metric.key];
                    const isBest = bestCompanyIds.has(company.companyId);

                    return (
                      <td
                        key={company.companyId}
                        className={`border-b border-slate-200 px-5 py-3 text-right ${
                          isBest ? "bg-emerald-50" : ""
                        }`}
                      >
                        <span className="block font-mono font-medium text-slate-900">
                          {formatValue(value.numeric)}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {value.changePercent === null
                            ? company.previousPeriodLabel
                              ? "insufficient data"
                              : "No previous data"
                            : `${formatSigned(value.changePercent)}% vs previous`}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">
        ハイライトは方向性が比較的明確な指標のみです。企業規模、会計方針、業種差を考慮した投資判断を示すものではありません。
      </p>
    </section>
  );
}

function CardStatsComparisonTable({
  companies,
}: {
  companies: ComparisonCompany[];
}) {
  const statDefinitions = companies[0]?.cardStats ?? [];

  return (
    <section>
      <h2 className="text-lg font-semibold text-slate-950">
        Company Card Stats
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        既存のCompany Card生成ロジックによる状態スコアを比較します。
      </p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 min-w-64 border-r border-b border-slate-200 bg-slate-100 px-5 py-4 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                stat
              </th>
              {companies.map((company) => (
                <th
                  key={company.companyId}
                  className="min-w-56 border-b border-slate-200 bg-slate-50 px-5 py-4 text-right font-semibold text-slate-950"
                >
                  {company.ticker} / {company.companyName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {statDefinitions.map((definition) => {
              const bestCompanyIds = getBestStatCompanyIds(
                companies,
                definition.key,
              );

              return (
                <tr key={definition.key}>
                  <th className="sticky left-0 z-10 border-r border-b border-slate-200 bg-white px-5 py-3 text-left font-medium text-slate-700">
                    {definition.label}
                  </th>
                  {companies.map((company) => {
                    const score =
                      company.cardStats.find(
                        (stat) => stat.key === definition.key,
                      )?.score ?? 0;

                    return (
                      <td
                        key={company.companyId}
                        className={`border-b border-slate-200 px-5 py-3 text-right ${
                          bestCompanyIds.has(company.companyId)
                            ? "bg-emerald-50"
                            : ""
                        }`}
                      >
                        <span className="font-mono font-semibold text-slate-900">
                          {score}
                        </span>
                        <span className="text-xs text-slate-500"> / 100</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function formatValue(value: number | null) {
  if (value === null) {
    return "No data";
  }

  return new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 4,
  }).format(value);
}

function formatSigned(value: number) {
  const formatted = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 2,
  }).format(value);

  return value > 0 ? `+${formatted}` : formatted;
}
