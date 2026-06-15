import Link from "next/link";
import type {
  CompanyCardBadge,
  CompanyCardData,
} from "@/domain/company-card";

type CompanyCardProps = {
  card: CompanyCardData;
  variant?: "detail" | "gallery";
  href?: string;
  snapshotCount?: number;
  priceSummary?: GalleryPriceSummary;
  latestObservation?: GalleryObservation | null;
};

type GalleryPriceSummary = {
  decisionPrice: string;
  currentPrice: string;
  changePercent: number | null;
  elapsedDays: number | null;
};

type GalleryObservation = {
  observedAt: string;
  summary: string;
};

const badgeStyles: Record<CompanyCardBadge["tone"], string> = {
  positive: "border-emerald-200 bg-emerald-50 text-emerald-800",
  watch: "border-cyan-200 bg-cyan-50 text-cyan-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
};

const gapStyles: Record<CompanyCardData["gapStatus"], string> = {
  on_track: "bg-emerald-100 text-emerald-800",
  watch: "bg-amber-100 text-amber-800",
  warning: "bg-rose-100 text-rose-800",
  insufficient_data: "bg-slate-100 text-slate-500",
};

export function CompanyCard({
  card,
  variant = "detail",
  href,
  snapshotCount,
  priceSummary,
  latestObservation,
}: CompanyCardProps) {
  if (variant === "gallery" && href) {
    return (
      <GalleryCompanyCard
        card={card}
        href={href}
        snapshotCount={snapshotCount ?? 0}
        priceSummary={priceSummary}
        latestObservation={latestObservation}
      />
    );
  }

  return (
    <section>
      <div>
        <h2 className="text-lg font-semibold text-slate-950">Company Card</h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
          分析管理の進捗と登録データ上の特徴を可視化したカードです。スコアやBadgeは投資助言・推奨度ではなく、最終判断は人間が行います。
        </p>
      </div>

      <article
        className={`mt-4 overflow-hidden rounded-2xl border bg-white shadow-sm ${
          card.hasAlert ? "border-amber-300" : "border-slate-300"
        }`}
      >
        <header className="border-b border-slate-200 bg-slate-950 px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs tracking-[0.18em] text-cyan-300 uppercase">
                {card.ticker} · {card.market}
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                {card.companyName}
              </h3>
              <p className="mt-1 text-sm text-slate-300">{card.industry}</p>
            </div>
            <div className="text-right">
              <span className="inline-flex rounded-full border border-slate-600 bg-slate-900 px-3 py-1 font-mono text-xs text-slate-200">
                {card.cardType}
              </span>
              <p className="mt-2 text-3xl font-semibold">Lv.{card.level}</p>
              <p className="text-xs text-slate-400">analysis progress</p>
            </div>
          </div>
        </header>

        <div className="grid gap-0 xl:grid-cols-[1fr_1.4fr]">
          <div className="border-b border-slate-200 p-6 xl:border-r xl:border-b-0">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
              <CardField label="Main Attribute" value={card.mainAttribute} />
              <CardField
                label="Sub Attributes"
                value={
                  card.subAttributes.length > 0
                    ? card.subAttributes.join(" / ")
                    : "Not set"
                }
              />
              <CardField label="Thesis Status" value={card.thesisStatus} />
              <div>
                <p className="font-mono text-xs text-slate-500">Gap Status</p>
                <span
                  className={`mt-2 inline-flex rounded-full px-2.5 py-1 font-mono text-xs font-semibold ${gapStyles[card.gapStatus]}`}
                >
                  {card.gapStatus}
                </span>
              </div>
            </div>

            <div className="mt-7">
              <p className="font-mono text-xs text-slate-500">Badges</p>
              {card.badges.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">No badges</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {card.badges.map((badge) => (
                    <span
                      key={badge.id}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${badgeStyles[badge.tone]}`}
                    >
                      {badge.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between gap-4">
              <p className="font-mono text-xs text-slate-500">
                Financial Stats
              </p>
              <p className="text-xs text-slate-500">state visualization / 100</p>
            </div>
            <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {card.stats.map((stat) => (
                <div key={stat.key}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-slate-700">
                      {stat.label}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {stat.score}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={stat.label}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={stat.score}
                  >
                    <div
                      className={getStatBarClassName(stat.score)}
                      style={{ width: `${stat.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}

function GalleryCompanyCard({
  card,
  href,
  snapshotCount,
  priceSummary,
  latestObservation,
}: {
  card: CompanyCardData;
  href: string;
  snapshotCount: number;
  priceSummary?: GalleryPriceSummary;
  latestObservation?: GalleryObservation | null;
}) {
  const needsMoreSnapshots = snapshotCount < 2;

  return (
    <Link
      href={href}
      className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-700"
      aria-label={`${card.companyName}のCompany詳細へ`}
    >
      <article
        className={`h-full overflow-hidden rounded-2xl border bg-white shadow-sm transition group-hover:-translate-y-0.5 group-hover:shadow-md ${
          card.hasAlert ? "border-amber-300" : "border-slate-300"
        }`}
      >
        <header className="border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-mono text-xs tracking-[0.16em] text-white uppercase">
                {card.ticker} · {card.market} · {card.industry}
              </p>
              <h3 className="mt-2 truncate text-xl font-semibold">
                {card.companyName}
              </h3>
              <PriceSummary summary={priceSummary} />
            </div>
            <div className="shrink-0 text-right">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 font-mono text-xs font-semibold ${gapStyles[card.gapStatus]}`}
              >
                {card.gapStatus}
              </span>
              <p className="mt-2 text-2xl font-semibold">Lv.{card.level}</p>
            </div>
          </div>
        </header>

        <div className="p-5">
          {needsMoreSnapshots ? (
            <p className="mb-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Analysis insufficient: FinancialSnapshot {snapshotCount}/2
            </p>
          ) : null}

          <div className="mt-5">
            <p className="font-mono text-xs text-slate-500">Financial Stats</p>
            <div className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">
              {card.stats.map((stat) => (
                <div key={stat.key}>
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="truncate text-slate-600">{stat.label}</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {stat.score}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={getStatBarClassName(stat.score)}
                      style={{ width: `${stat.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="font-mono text-xs text-slate-500">Badges</p>
            {card.badges.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">No badges</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {card.badges.map((badge) => (
                  <span
                    key={badge.id}
                    className={`rounded-full border px-2 py-1 text-[11px] font-medium ${badgeStyles[badge.tone]}`}
                  >
                    {badge.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {latestObservation ? (
            <div className="mt-5 rounded-lg bg-slate-50 p-4">
              <p className="font-mono text-xs text-slate-500">
                Latest Observation ·{" "}
                {formatObservationDate(latestObservation.observedAt)}
              </p>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-700">
                {latestObservation.summary}
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              <p className="font-mono text-xs text-slate-500">
                Latest Observation
              </p>
              <p className="mt-2 text-sm text-slate-600">Not observed yet</p>
            </div>
          )}

          <p className="mt-5 border-t border-slate-100 pt-4 text-right text-xs font-medium text-cyan-700">
            Company詳細へ →
          </p>
        </div>
      </article>
    </Link>
  );
}

function formatObservationDate(value: string) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function PriceSummary({
  summary,
}: {
  summary: GalleryPriceSummary | undefined;
}) {
  if (!summary) {
    return null;
  }

  const changeTone =
    summary.changePercent === null || summary.changePercent === 0
      ? "text-slate-300"
      : summary.changePercent > 0
        ? "text-cyan-300"
        : "text-red-300";
  const changeLabel =
    summary.changePercent === null
      ? "No data"
      : `${summary.changePercent > 0 ? "+" : ""}${new Intl.NumberFormat(
          "ja-JP",
          { maximumFractionDigits: 2 },
        ).format(summary.changePercent)}%`;
  const elapsedLabel =
    summary.elapsedDays === null ? "No data" : `${summary.elapsedDays}日経過`;

  return (
    <p className="mt-2 text-sm text-slate-300">
      {summary.decisionPrice} →{" "}
      <span className={changeTone}>
        {summary.currentPrice}（{changeLabel}・{elapsedLabel}）
      </span>
    </p>
  );
}

function CardField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function getStatBarClassName(score: number) {
  if (score >= 70) {
    return "h-full rounded-full bg-emerald-500";
  }

  if (score >= 45) {
    return "h-full rounded-full bg-cyan-500";
  }

  if (score > 0) {
    return "h-full rounded-full bg-amber-500";
  }

  return "h-full rounded-full bg-slate-300";
}
