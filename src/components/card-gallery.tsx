"use client";

import { useMemo, useState } from "react";
import { CompanyCard } from "@/components/company-card";
import type { CompanyCardData } from "@/domain/company-card";

type CardGalleryItem = {
  companyId: string;
  snapshotCount: number;
  decision: "BUY" | "MONITOR" | "PASS" | "EXIT" | null;
  priceSummary: {
    decisionPrice: string;
    currentPrice: string;
    changePercent: number | null;
    elapsedDays: number | null;
  };
  latestObservation: {
    observedAt: string;
    summary: string;
  } | null;
  isWatchlist: boolean;
  isDataInsufficient: boolean;
  card: CompanyCardData;
};

type CardGalleryProps = {
  items: CardGalleryItem[];
};

type Filters = {
  query: string;
  badge: string;
  level: string;
  watchStatus: string;
  gapStatus: string;
};

const initialFilters: Filters = {
  query: "",
  badge: "",
  level: "",
  watchStatus: "",
  gapStatus: "",
};

export function CardGallery({ items }: CardGalleryProps) {
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const options = useMemo(() => buildFilterOptions(items), [items]);
  const filteredItems = useMemo(
    () => items.filter((item) => matchesFilters(item, appliedFilters)),
    [appliedFilters, items],
  );
  const groupedItems = useMemo(
    () => ({
      buy: filteredItems.filter((item) => item.decision === "BUY"),
      monitor: filteredItems.filter((item) => item.decision === "MONITOR"),
      other: filteredItems.filter(
        (item) => item.decision !== "BUY" && item.decision !== "MONITOR",
      ),
    }),
    [filteredItems],
  );
  const hasDraftFilters = Object.values(draftFilters).some(Boolean);
  const hasAppliedFilters = Object.values(appliedFilters).some(Boolean);

  function updateFilter(key: keyof Filters, value: string) {
    setDraftFilters((current) => ({ ...current, [key]: value }));
  }

  function applyFilters() {
    setAppliedFilters(draftFilters);
  }

  function clearFilters() {
    setDraftFilters(initialFilters);
    setAppliedFilters(initialFilters);
  }

  return (
    <div className="space-y-6">
      <details className="group rounded-xl border border-slate-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-950">
          <span className="group-open:hidden">+ Detailed Filter</span>
          <span className="hidden group-open:inline">− Detailed Filter</span>
        </summary>

        <form
          className="border-t border-slate-200 px-5 pt-5 pb-5"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilters();
          }}
        >
          <div>
            <label
              htmlFor="card-search"
              className="text-sm font-medium text-slate-700"
            >
              Search
            </label>
            <input
              id="card-search"
              type="search"
              value={draftFilters.query}
              onChange={(event) => updateFilter("query", event.target.value)}
              placeholder="Ticker / Company Name / Industry"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FilterSelect
              id="watch-status"
              label="Watch Status"
              value={draftFilters.watchStatus}
              options={["BUY", "MONITOR", "OTHER"]}
              optionLabels={{ OTHER: "その他" }}
              onChange={(value) => updateFilter("watchStatus", value)}
            />
            <FilterSelect
              id="gap-status"
              label="Gap Status"
              value={draftFilters.gapStatus}
              options={options.gapStatuses}
              onChange={(value) => updateFilter("gapStatus", value)}
            />
            <FilterSelect
              id="badge"
              label="Badge"
              value={draftFilters.badge}
              options={options.badges}
              onChange={(value) => updateFilter("badge", value)}
            />
            <FilterSelect
              id="level"
              label="Level"
              value={draftFilters.level}
              options={options.levels}
              onChange={(value) => updateFilter("level", value)}
            />
          </div>

          <div className="mt-6 flex justify-end gap-2 border-t border-slate-200 pt-5">
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Apply Filter
            </button>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasDraftFilters && !hasAppliedFilters}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Clear Filter
            </button>
          </div>
        </form>
      </details>

      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold text-slate-950">Companies</h2>
        <span className="shrink-0 text-sm text-slate-500">
          {filteredItems.length} / {items.length}件
        </span>
      </div>

      {filteredItems.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8">
          <h3 className="font-semibold text-slate-950">
            条件に一致するCompany Cardがありません
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            検索語またはフィルター条件が現在のカード属性と一致していません。
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Clear filters and show all cards
          </button>
        </section>
      ) : (
        <div className="space-y-10">
          <GallerySection title="BUY" items={groupedItems.buy} />
          <GallerySection title="MONITOR" items={groupedItems.monitor} />
          {groupedItems.other.length > 0 ? (
            <GallerySection title="OTHER" items={groupedItems.other} />
          ) : null}
        </div>
      )}
    </div>
  );
}

function GallerySection({
  title,
  items,
}: {
  title: "BUY" | "MONITOR" | "OTHER";
  items: CardGalleryItem[];
}) {
  return (
    <section>
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <h3 className="text-base font-semibold text-slate-950">{title}</h3>
        <span className="text-sm text-slate-500">{items.length}件</span>
      </div>
      {items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-5 text-sm text-slate-500">
          {title}対象のCompanyはありません
        </p>
      ) : (
        <div className="mt-5 grid items-start gap-6 xl:grid-cols-2">
          {items.map((item) => (
            <CompanyCard
              key={item.companyId}
              card={item.card}
              variant="gallery"
              href={`/companies/${item.companyId}`}
              snapshotCount={item.snapshotCount}
              priceSummary={item.priceSummary}
              latestObservation={item.latestObservation}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function FilterSelect({
  id,
  label,
  value,
  options,
  optionLabels,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  optionLabels?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <label htmlFor={id} className="text-sm font-medium text-slate-700">
      {label}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabels?.[option] ??
              (id === "level" ? `Lv.${option}` : option)}
          </option>
        ))}
      </select>
    </label>
  );
}

function buildFilterOptions(items: CardGalleryItem[]) {
  return {
    badges: uniqueSorted(
      items.flatMap((item) => item.card.badges.map((badge) => badge.label)),
    ),
    levels: uniqueSorted(
      items.map((item) => item.card.level.toString()),
      (left, right) => Number(left) - Number(right),
    ),
    gapStatuses: uniqueSorted(items.map((item) => item.card.gapStatus)),
  };
}

function uniqueSorted(
  values: string[],
  compare: (left: string, right: string) => number = (left, right) =>
    left.localeCompare(right),
) {
  return [...new Set(values)].sort(compare);
}

function matchesFilters(item: CardGalleryItem, filters: Filters) {
  const { card } = item;
  const query = filters.query.trim().toLocaleLowerCase();
  const searchableText = [card.ticker, card.companyName, card.industry]
    .join(" ")
    .toLocaleLowerCase();

  return (
    (!query || searchableText.includes(query)) &&
    (!filters.badge ||
      card.badges.some((badge) => badge.label === filters.badge)) &&
    (!filters.level || card.level.toString() === filters.level) &&
    (!filters.watchStatus ||
      getWatchStatus(item.decision) === filters.watchStatus) &&
    (!filters.gapStatus || card.gapStatus === filters.gapStatus)
  );
}

function getWatchStatus(decision: CardGalleryItem["decision"]) {
  if (decision === "BUY" || decision === "MONITOR") {
    return decision;
  }

  return "OTHER";
}
