"use client";

import { useMemo, useState } from "react";
import {
  comparisonMetrics,
  getBestCompanyIds,
  getBestStatCompanyIds,
  type ComparisonCompany,
  type ComparisonMetricKey,
} from "@/domain/company-comparison";

type CompanyComparisonProps = {
  companies: ComparisonCompany[];
};

type DisplayMode = "actual" | "change" | "both";
type ComparisonBasis = "previous" | "offset" | "average";

const maximumCompanies = 5;

export function CompanyComparison({ companies }: CompanyComparisonProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    companies
      .slice(0, Math.min(2, companies.length))
      .map((item) => item.companyId),
  );
  const [displayMode, setDisplayMode] = useState<DisplayMode>("change");
  const [comparisonBasis, setComparisonBasis] =
    useState<ComparisonBasis>("previous");
  const [comparisonOffset, setComparisonOffset] = useState(1);
  const [averageFromOffset, setAverageFromOffset] = useState(1);
  const [averageToOffset, setAverageToOffset] = useState(2);

  const selectedCompanies = useMemo(
    () =>
      selectedIds.flatMap((id) => {
        const company = companies.find((item) => item.companyId === id);
        return company ? [company] : [];
      }),
    [companies, selectedIds],
  );

  function updateCompanySelection(companyId: string, checked: boolean) {
    setSelectedIds((current) => {
      if (!checked) {
        return current.filter((id) => id !== companyId);
      }

      if (current.includes(companyId) || current.length >= maximumCompanies) {
        return current;
      }

      return [...current, companyId];
    });
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-950">
            Select Companies
          </h2>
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
                    updateCompanySelection(
                      company.companyId,
                      event.target.checked,
                    )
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

      {selectedCompanies.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8">
          <h2 className="font-semibold text-slate-950">
            表示するCompanyを選択
          </h2>
        </section>
      ) : (
        <>
          <FinancialComparisonTable
            key={`financial-${selectedIds.join("-")}`}
            companies={selectedCompanies}
            displayMode={displayMode}
            comparisonBasis={comparisonBasis}
            comparisonOffset={comparisonOffset}
            averageFromOffset={averageFromOffset}
            averageToOffset={averageToOffset}
            onDisplayModeChange={setDisplayMode}
            onComparisonBasisChange={setComparisonBasis}
            onComparisonOffsetChange={setComparisonOffset}
            onAverageFromOffsetChange={setAverageFromOffset}
            onAverageToOffsetChange={setAverageToOffset}
          />
          <CardStatsComparisonTable
            key={`stats-${selectedIds.join("-")}`}
            companies={selectedCompanies}
          />
        </>
      )}
    </div>
  );
}

function FinancialComparisonTable({
  companies,
  displayMode,
  comparisonBasis,
  comparisonOffset,
  averageFromOffset,
  averageToOffset,
  onDisplayModeChange,
  onComparisonBasisChange,
  onComparisonOffsetChange,
  onAverageFromOffsetChange,
  onAverageToOffsetChange,
}: {
  companies: ComparisonCompany[];
  displayMode: DisplayMode;
  comparisonBasis: ComparisonBasis;
  comparisonOffset: number;
  averageFromOffset: number;
  averageToOffset: number;
  onDisplayModeChange: (mode: DisplayMode) => void;
  onComparisonBasisChange: (basis: ComparisonBasis) => void;
  onComparisonOffsetChange: (offset: number) => void;
  onAverageFromOffsetChange: (offset: number) => void;
  onAverageToOffsetChange: (offset: number) => void;
}) {
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-950">
          Financial Metrics
        </h2>
      </div>

      <ComparisonControls
        displayMode={displayMode}
        comparisonBasis={comparisonBasis}
        comparisonOffset={comparisonOffset}
        averageFromOffset={averageFromOffset}
        averageToOffset={averageToOffset}
        onDisplayModeChange={onDisplayModeChange}
        onComparisonBasisChange={onComparisonBasisChange}
        onComparisonOffsetChange={onComparisonOffsetChange}
        onAverageFromOffsetChange={onAverageFromOffsetChange}
        onAverageToOffsetChange={onAverageToOffsetChange}
      />

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 min-w-64 border-r border-b border-slate-200 bg-slate-100 px-5 py-4 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                指標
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
                    {company.latestPeriodLabel ?? "No data"}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparisonMetrics.map((metric) => {
              const bestCompanyIds =
                displayMode === "change"
                  ? new Set<string>()
                  : getBestCompanyIds(
                      companies,
                      metric.key,
                      metric.preference,
                    );

              return (
                <tr key={metric.key}>
                  <th className="sticky left-0 z-10 border-r border-b border-slate-200 bg-white px-5 py-3 text-left text-xs font-medium text-slate-700">
                    {metric.label}
                  </th>
                  {companies.map((company) => {
                    const currentValue = company.metrics[metric.key].numeric;
                    const baseline = getBaselineValue({
                      company,
                      metricKey: metric.key,
                      comparisonBasis,
                      comparisonOffset,
                      averageFromOffset,
                      averageToOffset,
                    });
                    const changePercent = calculateChange(
                      baseline.value,
                      currentValue,
                    );

                    return (
                      <td
                        key={company.companyId}
                        className={`border-b border-slate-200 px-5 py-3 text-right ${
                          bestCompanyIds.has(company.companyId)
                            ? "bg-emerald-50"
                            : ""
                        }`}
                      >
                        {(displayMode === "actual" ||
                          displayMode === "both") && (
                          <span className="block font-mono font-medium text-slate-900">
                            {formatValue(currentValue)}
                          </span>
                        )}
                        {(displayMode === "change" ||
                          displayMode === "both") && (
                          <span
                            className={`block font-mono font-medium ${
                              displayMode === "both" ? "mt-1 text-xs" : ""
                            } ${getChangeColor(changePercent)}`}
                          >
                            {changePercent === null
                              ? "No data"
                              : `${formatSigned(changePercent)}%`}
                          </span>
                        )}
                        {(displayMode === "change" ||
                          displayMode === "both") && (
                          <span className="mt-1 block text-xs text-slate-500">
                            {baseline.label}
                          </span>
                        )}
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

function ComparisonControls({
  displayMode,
  comparisonBasis,
  comparisonOffset,
  averageFromOffset,
  averageToOffset,
  onDisplayModeChange,
  onComparisonBasisChange,
  onComparisonOffsetChange,
  onAverageFromOffsetChange,
  onAverageToOffsetChange,
}: {
  displayMode: DisplayMode;
  comparisonBasis: ComparisonBasis;
  comparisonOffset: number;
  averageFromOffset: number;
  averageToOffset: number;
  onDisplayModeChange: (mode: DisplayMode) => void;
  onComparisonBasisChange: (basis: ComparisonBasis) => void;
  onComparisonOffsetChange: (offset: number) => void;
  onAverageFromOffsetChange: (offset: number) => void;
  onAverageToOffsetChange: (offset: number) => void;
}) {
  return (
    <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-2">
      <label className="text-sm font-medium text-slate-700">
        表示方法
        <select
          value={displayMode}
          onChange={(event) =>
            onDisplayModeChange(event.target.value as DisplayMode)
          }
          className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="change">増減率のみ</option>
          <option value="actual">当期実数のみ</option>
          <option value="both">当期実数と増減率</option>
        </select>
      </label>

      <label className="text-sm font-medium text-slate-700">
        増減率の比較基準
        <select
          value={comparisonBasis}
          onChange={(event) =>
            onComparisonBasisChange(event.target.value as ComparisonBasis)
          }
          disabled={displayMode === "actual"}
          className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
        >
          <option value="previous">前期比較</option>
          <option value="offset">指定期間比較</option>
          <option value="average">指定期間平均比較</option>
        </select>
      </label>

      {displayMode !== "actual" && comparisonBasis === "offset" && (
        <OffsetInput
          label="何期前と比較"
          value={comparisonOffset}
          onChange={onComparisonOffsetChange}
        />
      )}

      {displayMode !== "actual" && comparisonBasis === "average" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
          <OffsetInput
            label="何期前から"
            value={averageFromOffset}
            onChange={onAverageFromOffsetChange}
          />
          <OffsetInput
            label="何期前まで"
            value={averageToOffset}
            onChange={onAverageToOffsetChange}
          />
        </div>
      )}
    </div>
  );
}

function OffsetInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (offset: number) => void;
}) {
  return (
    <label className="text-sm font-medium text-slate-700">
      {label}
      <div className="mt-2 flex items-center gap-2">
        <input
          type="number"
          min={1}
          step={1}
          value={value}
          onChange={(event) =>
            onChange(Math.max(1, Number(event.target.value) || 1))
          }
          className="block w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
        />
        <span className="text-sm text-slate-500">期前</span>
      </div>
    </label>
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
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 min-w-64 border-r border-b border-slate-200 bg-slate-100 px-5 py-4 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                スコア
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

function getBaselineValue({
  company,
  metricKey,
  comparisonBasis,
  comparisonOffset,
  averageFromOffset,
  averageToOffset,
}: {
  company: ComparisonCompany;
  metricKey: ComparisonMetricKey;
  comparisonBasis: ComparisonBasis;
  comparisonOffset: number;
  averageFromOffset: number;
  averageToOffset: number;
}): { value: number | null; label: string } {
  if (comparisonBasis === "previous") {
    return {
      value: company.snapshots[1]?.metrics[metricKey] ?? null,
      label: company.previousPeriodLabel
        ? `${company.previousPeriodLabel}比`
        : "前期データなし",
    };
  }

  if (comparisonBasis === "offset") {
    const snapshot = company.snapshots[comparisonOffset];

    return {
      value: snapshot?.metrics[metricKey] ?? null,
      label: snapshot
        ? `${comparisonOffset}期前（${snapshot.periodLabel}）比`
        : `${comparisonOffset}期前のデータなし`,
    };
  }

  const rangeStart = Math.min(averageFromOffset, averageToOffset);
  const rangeEnd = Math.max(averageFromOffset, averageToOffset);
  const values = company.snapshots
    .slice(rangeStart, rangeEnd + 1)
    .flatMap((snapshot) => {
    const value = snapshot.metrics[metricKey];
    return value === null ? [] : [value];
  });

  return {
    value:
      values.length === 0
        ? null
        : values.reduce((sum, value) => sum + value, 0) / values.length,
    label:
      values.length === 0
        ? `${rangeStart}〜${rangeEnd}期前のデータなし`
        : `${rangeStart}〜${rangeEnd}期前平均比`,
  };
}

function calculateChange(baseline: number | null, current: number | null) {
  if (baseline === null || baseline === 0 || current === null) {
    return null;
  }

  return ((current - baseline) / Math.abs(baseline)) * 100;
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

function getChangeColor(value: number | null) {
  if (value === null || value === 0) {
    return "text-slate-500";
  }

  return value > 0 ? "text-cyan-700" : "text-red-600";
}
