import type {
  CompanyCardBadge,
  CompanyCardData,
  CompanyCardStat,
} from "@/domain/company-card";
import { DictionaryHelpLink } from "@/components/dictionary-help-link";

type CompanyCardExplanationsProps = {
  card: CompanyCardData;
};

const badgeTypeStyles: Record<CompanyCardBadge["type"], string> = {
  positive: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
};

export function CompanyCardExplanations({
  card,
}: CompanyCardExplanationsProps) {
  return (
    <section className="space-y-8">
      <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 px-5 py-4 text-sm leading-6 text-cyan-950">
        Score and badges are for visualization and learning, not investment
        advice. 最終投資判断は人間が行います。
      </div>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Score Explanation
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              各スコアを構成するMock Financial Analysisの判定と、使用する財務指標を確認できます。
            </p>
          </div>
          <DictionaryHelpLink label="Dictionaryで全定義を見る" />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {card.stats.map((stat) => (
            <StatExplanation key={stat.key} stat={stat} />
          ))}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Badge Explanation
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              現在付与されているBadgeの条件と、確認対象の指標を表示します。
            </p>
          </div>
          <DictionaryHelpLink
            label="DictionaryでBadge定義を見る"
            section="badges"
          />
        </div>
        {card.badges.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6">
            <h3 className="font-semibold text-slate-950">No badges yet</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Financial Snapshotが不足しているか、現在のルールに該当する特徴がありません。2期以上のデータを登録して再確認してください。
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {card.badges.map((badge) => (
              <article
                key={badge.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <DictionaryHelpLink
                    label={badge.label}
                    badgeId={badge.id}
                    className="font-semibold text-slate-950 hover:text-cyan-800"
                  />
                  <span
                    className={`rounded-full border px-2.5 py-1 font-mono text-xs font-medium ${badgeTypeStyles[badge.type]}`}
                  >
                    {badge.type}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-700">
                  {badge.description}
                </p>
                <div className="mt-4 rounded-lg bg-slate-50 p-4">
                  <p className="font-mono text-xs text-slate-500">
                    Why this badge
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    {badge.reason}
                  </p>
                </div>
                <MetricTags metrics={badge.relatedMetrics} />
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function StatExplanation({ stat }: { stat: CompanyCardStat }) {
  return (
    <details className="group rounded-xl border border-slate-200 bg-white shadow-sm open:border-cyan-300">
      <summary className="cursor-pointer list-none p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <DictionaryHelpLink
              label={stat.label}
              scoreKey={stat.key}
              className="font-semibold text-slate-950 hover:text-cyan-800"
            />
            <p className="mt-1 text-sm text-slate-600">
              {stat.shortDescription}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-2xl font-semibold text-slate-950">
              {stat.score}
            </p>
            <p className="text-xs text-slate-500">/ 100</p>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className={getStatBarClassName(stat.score)}
            style={{ width: `${stat.score}%` }}
          />
        </div>
        <p className="mt-3 text-xs font-medium text-cyan-700 group-open:hidden">
          Show calculation details
        </p>
      </summary>

      <div className="border-t border-slate-200 px-5 pt-4 pb-5">
        <p className="text-sm leading-6 text-slate-700">{stat.explanation}</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <FactorList
            title="Positive factors"
            factors={stat.positiveFactors}
            emptyLabel="No positive factors"
            className="border-emerald-200 bg-emerald-50/60"
          />
          <FactorList
            title="Neutral factors"
            factors={stat.neutralFactors}
            emptyLabel="No neutral factors"
            className="border-cyan-200 bg-cyan-50/60"
          />
          <FactorList
            title="Negative factors"
            factors={stat.negativeFactors}
            emptyLabel="No warning factors"
            className="border-amber-200 bg-amber-50/60"
          />
          <FactorList
            title="Insufficient data"
            factors={stat.insufficientDataFactors}
            emptyLabel="No missing factors"
            className="border-slate-200 bg-slate-50"
          />
        </div>
        <MetricTags metrics={stat.relatedMetrics} />
      </div>
    </details>
  );
}

function FactorList({
  title,
  factors,
  emptyLabel,
  className,
}: {
  title: string;
  factors: string[];
  emptyLabel: string;
  className: string;
}) {
  return (
    <div className={`rounded-lg border p-4 ${className}`}>
      <p className="font-mono text-xs font-semibold text-slate-700">{title}</p>
      {factors.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">{emptyLabel}</p>
      ) : (
        <ul className="mt-2 space-y-2 text-xs leading-5 text-slate-700">
          {factors.map((factor) => (
            <li key={factor}>{factor}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MetricTags({ metrics }: { metrics: string[] }) {
  return (
    <div className="mt-5">
      <p className="font-mono text-xs text-slate-500">Related metrics</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {metrics.map((metric) => (
          <span
            key={metric}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700"
          >
            {metric}
          </span>
        ))}
      </div>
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
