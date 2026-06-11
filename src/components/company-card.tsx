import type {
  CompanyCardBadge,
  CompanyCardData,
} from "@/domain/company-card";

type CompanyCardProps = {
  card: CompanyCardData;
};

const badgeStyles: Record<CompanyCardBadge["tone"], string> = {
  positive: "border-emerald-200 bg-emerald-50 text-emerald-800",
  watch: "border-cyan-200 bg-cyan-50 text-cyan-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
};

const gapStyles: Record<CompanyCardData["gapStatus"], string> = {
  on_track: "bg-emerald-100 text-emerald-800",
  watch: "bg-cyan-100 text-cyan-800",
  warning: "bg-amber-100 text-amber-800",
  insufficient_data: "bg-slate-100 text-slate-500",
};

export function CompanyCard({ card }: CompanyCardProps) {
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
