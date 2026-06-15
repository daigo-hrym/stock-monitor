import type { Metadata } from "next";
import Link from "next/link";
import { DecisionType } from "@/generated/prisma/enums";
import { EmptyState } from "@/components/empty-state";
import { NextActionSummary } from "@/components/next-action-summary";
import {
  formatDecimal,
  formatPeriodEndDate,
} from "@/lib/financial-snapshot";
import {
  getWatchlistItems,
  type WatchlistItem,
} from "@/lib/watchlist-data";

export const metadata: Metadata = {
  title: "Watchlist",
};

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const watchlistItems = await getWatchlistItems();
  const buyItems = watchlistItems.filter(
    (item) => item.latestDecision.decision === DecisionType.BUY,
  );
  const monitorItems = watchlistItems.filter(
    (item) => item.latestDecision.decision === DecisionType.MONITOR,
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold text-slate-950">Companies</h2>
        <span className="text-sm text-slate-500">{watchlistItems.length}件</span>
      </div>

      {watchlistItems.length === 0 ? (
        <EmptyState
          title="Watchlistは空です"
          reason="Watchlistには、最新のInvestment DecisionがBUYまたはMONITORのCompanyが表示されます。"
          actionLabel="Register BUY or MONITOR decision"
          actionHref="/companies"
        />
      ) : (
        <div className="space-y-10">
          <WatchlistSection title="BUY" items={buyItems} />
          <WatchlistSection title="MONITOR" items={monitorItems} />
        </div>
      )}
    </div>
  );
}

function WatchlistSection({
  title,
  items,
}: {
  title: "BUY" | "MONITOR";
  items: WatchlistItem[];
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
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          {items.map((item) => (
            <WatchlistCard key={item.company.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

function WatchlistCard({ item }: { item: WatchlistItem }) {
  const {
    company,
    latestDecision,
    latestObservation,
    priceChange,
    nextAction,
    staleness,
  } = item;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <p className="font-mono text-xs text-slate-500">
          {company.ticker} · {company.exchange}
        </p>
        <h3 className="mt-1 text-xl font-semibold text-slate-950">
          {company.name}
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          {company.industry || "No data"}
        </p>
      </div>

      <div className="mt-5">
        <NextActionSummary
          nextAction={nextAction}
          staleness={staleness}
          compact
        />
      </div>

      <dl className="mt-6 grid gap-x-6 gap-y-5 text-sm sm:grid-cols-2">
        <DataItem
          label="Decision Date"
          value={formatDecisionDate(latestDecision.decisionDate)}
        />
        <div aria-hidden="true" className="hidden sm:block" />
        <DataItem
          label="Decision Price"
          value={withCurrency(
            formatDecimal(latestDecision.decisionPrice),
            latestDecision.decisionPrice ? latestDecision.currency : null,
          )}
        />
        <DataItem
          label="Current Price"
          value={formatCurrentPrice(
            latestObservation?.currentPrice
              ? withCurrency(
                  formatDecimal(latestObservation.currentPrice),
                  company.currency,
                )
              : "No data",
            priceChange,
          )}
        />
      </dl>

      {latestObservation ? (
        <div className="mt-5 rounded-lg bg-slate-50 p-4">
          <p className="font-mono text-xs text-slate-500">
            Latest Observation ·{" "}
            {formatPeriodEndDate(latestObservation.observedAt)}
          </p>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-700">
            {latestObservation.summary}
          </p>
        </div>
      ) : null}

      <Link
        href={`/companies/${company.id}`}
        className="mt-6 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
      >
        Company詳細へ
      </Link>
    </article>
  );
}

function DataItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function formatSigned(value: number) {
  const formatted = new Intl.NumberFormat("ja-JP", {
    maximumFractionDigits: 2,
  }).format(value);

  return value > 0 ? `+${formatted}` : formatted;
}

function withCurrency(value: string, currency: string | null) {
  return currency ? `${value} ${currency}` : value;
}

function formatCurrentPrice(value: string, priceChange: number | null) {
  if (priceChange === null) {
    return value;
  }

  return `${value} (${formatSigned(priceChange)}%)`;
}

function formatDecisionDate(value: Date) {
  const formattedDate = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
  const elapsedDays = differenceInTokyoCalendarDays(new Date(), value);

  return `${formattedDate} (${elapsedDays}日経過)`;
}

function differenceInTokyoCalendarDays(later: Date, earlier: Date) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const laterParts = getDateParts(formatter, later);
  const earlierParts = getDateParts(formatter, earlier);

  return Math.max(
    0,
    Math.floor(
      (Date.UTC(laterParts.year, laterParts.month - 1, laterParts.day) -
        Date.UTC(
          earlierParts.year,
          earlierParts.month - 1,
          earlierParts.day,
        )) /
        (24 * 60 * 60 * 1000),
    ),
  );
}

function getDateParts(formatter: Intl.DateTimeFormat, value: Date) {
  const parts = formatter.formatToParts(value);

  return {
    year: Number(parts.find((part) => part.type === "year")?.value),
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}
