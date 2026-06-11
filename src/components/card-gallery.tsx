"use client";

import { useMemo, useState } from "react";
import { CompanyCard } from "@/components/company-card";
import type { CompanyCardData } from "@/domain/company-card";

type CardGalleryItem = {
  companyId: string;
  snapshotCount: number;
  isWatchlist: boolean;
  isDataInsufficient: boolean;
  card: CompanyCardData;
};

type CardGalleryProps = {
  items: CardGalleryItem[];
};

type Filters = {
  query: string;
  mainAttribute: string;
  subAttribute: string;
  badge: string;
  cardType: string;
  level: string;
  thesisStatus: string;
  gapStatus: string;
  watchlistOnly: boolean;
  warningOnly: boolean;
  dataInsufficientOnly: boolean;
};

const initialFilters: Filters = {
  query: "",
  mainAttribute: "",
  subAttribute: "",
  badge: "",
  cardType: "",
  level: "",
  thesisStatus: "",
  gapStatus: "",
  watchlistOnly: false,
  warningOnly: false,
  dataInsufficientOnly: false,
};

export function CardGallery({ items }: CardGalleryProps) {
  const [filters, setFilters] = useState(initialFilters);
  const options = useMemo(() => buildFilterOptions(items), [items]);
  const filteredItems = useMemo(
    () => items.filter((item) => matchesFilters(item, filters)),
    [filters, items],
  );
  const hasActiveFilters = Object.values(filters).some(Boolean);

  function updateFilter(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function updateToggle(
    key: "watchlistOnly" | "warningOnly" | "dataInsufficientOnly",
    value: boolean,
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Card Filters
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              複数の条件を組み合わせて絞り込みます。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFilters(initialFilters)}
            disabled={!hasActiveFilters}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear filters
          </button>
        </div>

        <div className="mt-5">
          <label
            htmlFor="card-search"
            className="text-sm font-medium text-slate-700"
          >
            Search
          </label>
          <input
            id="card-search"
            type="search"
            value={filters.query}
            onChange={(event) => updateFilter("query", event.target.value)}
            placeholder="Ticker / Company Name / Industry"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FilterSelect
            id="main-attribute"
            label="Main Attribute"
            value={filters.mainAttribute}
            options={options.mainAttributes}
            onChange={(value) => updateFilter("mainAttribute", value)}
          />
          <FilterSelect
            id="sub-attribute"
            label="Sub Attribute"
            value={filters.subAttribute}
            options={options.subAttributes}
            onChange={(value) => updateFilter("subAttribute", value)}
          />
          <FilterSelect
            id="badge"
            label="Badge"
            value={filters.badge}
            options={options.badges}
            onChange={(value) => updateFilter("badge", value)}
          />
          <FilterSelect
            id="card-type"
            label="Card Type"
            value={filters.cardType}
            options={options.cardTypes}
            onChange={(value) => updateFilter("cardType", value)}
          />
          <FilterSelect
            id="level"
            label="Level"
            value={filters.level}
            options={options.levels}
            onChange={(value) => updateFilter("level", value)}
          />
          <FilterSelect
            id="thesis-status"
            label="Thesis Status"
            value={filters.thesisStatus}
            options={options.thesisStatuses}
            onChange={(value) => updateFilter("thesisStatus", value)}
          />
          <FilterSelect
            id="gap-status"
            label="Gap Status"
            value={filters.gapStatus}
            options={options.gapStatuses}
            onChange={(value) => updateFilter("gapStatus", value)}
          />
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-200 pt-5">
          <FilterToggle
            label="Watchlist only"
            checked={filters.watchlistOnly}
            onChange={(checked) => updateToggle("watchlistOnly", checked)}
          />
          <FilterToggle
            label="Warning only"
            checked={filters.warningOnly}
            onChange={(checked) => updateToggle("warningOnly", checked)}
          />
          <FilterToggle
            label="Data insufficient only"
            checked={filters.dataInsufficientOnly}
            onChange={(checked) =>
              updateToggle("dataInsufficientOnly", checked)
            }
          />
        </div>
      </section>

      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Companies</h2>
          <p className="mt-1 text-sm text-slate-500">
            Level、Stats、Badgeは分析管理状況の可視化であり、投資助言ではありません。
          </p>
        </div>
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
            onClick={() => setFilters(initialFilters)}
            className="mt-4 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Clear filters and show all cards
          </button>
        </section>
      ) : (
        <section className="grid items-start gap-6 xl:grid-cols-2">
          {filteredItems.map((item) => (
            <CompanyCard
              key={item.companyId}
              card={item.card}
              variant="gallery"
              href={`/companies/${item.companyId}`}
              snapshotCount={item.snapshotCount}
            />
          ))}
        </section>
      )}
    </div>
  );
}

function FilterToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition ${
        checked
          ? "border-cyan-300 bg-cyan-50 text-cyan-800"
          : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-cyan-700"
      />
      {label}
    </label>
  );
}

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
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
            {id === "level" ? `Lv.${option}` : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function buildFilterOptions(items: CardGalleryItem[]) {
  return {
    mainAttributes: uniqueSorted(
      items.map((item) => item.card.mainAttribute),
    ),
    subAttributes: uniqueSorted(
      items.flatMap((item) => item.card.subAttributes),
    ),
    badges: uniqueSorted(
      items.flatMap((item) => item.card.badges.map((badge) => badge.label)),
    ),
    cardTypes: uniqueSorted(items.map((item) => item.card.cardType)),
    levels: uniqueSorted(
      items.map((item) => item.card.level.toString()),
      (left, right) => Number(left) - Number(right),
    ),
    thesisStatuses: uniqueSorted(
      items.map((item) => item.card.thesisStatus),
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
    (!filters.mainAttribute ||
      card.mainAttribute === filters.mainAttribute) &&
    (!filters.subAttribute ||
      card.subAttributes.includes(filters.subAttribute)) &&
    (!filters.badge ||
      card.badges.some((badge) => badge.label === filters.badge)) &&
    (!filters.cardType || card.cardType === filters.cardType) &&
    (!filters.level || card.level.toString() === filters.level) &&
    (!filters.thesisStatus ||
      card.thesisStatus === filters.thesisStatus) &&
    (!filters.gapStatus || card.gapStatus === filters.gapStatus) &&
    (!filters.watchlistOnly || item.isWatchlist) &&
    (!filters.warningOnly || card.gapStatus === "warning") &&
    (!filters.dataInsufficientOnly || item.isDataInsufficient)
  );
}
