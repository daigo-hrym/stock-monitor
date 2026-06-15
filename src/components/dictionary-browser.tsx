import type {
  BadgeDictionaryEntry,
  DictionaryBadgeType,
  ScoreDictionaryEntry,
} from "@/domain/company-card-dictionary";

type DictionaryBrowserProps = {
  scores: ScoreDictionaryEntry[];
  badges: BadgeDictionaryEntry[];
};

const badgeStyles: Record<DictionaryBadgeType, string> = {
  positive: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
};

export function DictionaryBrowser({
  scores,
  badges,
}: DictionaryBrowserProps) {
  return (
    <div className="space-y-10">
      <section>
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-semibold text-slate-950">
            Financial Stat
          </h2>
          <span className="text-sm text-slate-500">{scores.length}件</span>
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          {scores.map((score) => (
            <ScoreDictionaryCard key={score.key} score={score} />
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-semibold text-slate-950">Badge</h2>
          <span className="text-sm text-slate-500">{badges.length}件</span>
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          {badges.map((badge) => (
            <BadgeDictionaryCard key={badge.id} badge={badge} />
          ))}
        </div>
      </section>
    </div>
  );
}

function ScoreDictionaryCard({ score }: { score: ScoreDictionaryEntry }) {
  return (
    <article
      id={`score-${score.key}`}
      className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-xl font-semibold text-slate-950">
        {score.name}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {score.shortDescription}
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <SignalList
          title="Positive signals"
          items={score.positiveSignals}
          className="border-emerald-200 bg-emerald-50/60"
        />
        <SignalList
          title="Warning signals"
          items={score.warningSignals}
          className="border-amber-200 bg-amber-50/60"
        />
      </div>

      <SignalList
        title="Insufficient data examples"
        items={score.insufficientDataExamples}
        className="mt-4 border-slate-200 bg-slate-50"
      />
      <MetricTags metrics={score.relatedMetrics} />
    </article>
  );
}

function BadgeDictionaryCard({ badge }: { badge: BadgeDictionaryEntry }) {
  return (
    <article
      id={`badge-${badge.id}`}
      className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-cyan-700">Company Card Badge</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            {badge.name}
          </h2>
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 font-mono text-xs font-medium ${badgeStyles[badge.type]}`}
        >
          {badge.type}
        </span>
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-600">
        {badge.description}
      </p>
      <DictionaryText label="When it appears" value={badge.whenItAppears} />
      <DictionaryText
        label="What to check next"
        value={badge.nextCheck}
        className="bg-cyan-50/60"
      />
      <MetricTags metrics={badge.relatedMetrics} />
    </article>
  );
}

function DictionaryText({
  label,
  value,
  className = "bg-slate-50",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`mt-5 rounded-lg p-4 ${className}`}>
      <p className="font-mono text-xs text-slate-500">{label}</p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{value}</p>
    </div>
  );
}

function SignalList({
  title,
  items,
  className,
}: {
  title: string;
  items: string[];
  className: string;
}) {
  return (
    <div className={`rounded-lg border p-4 ${className}`}>
      <p className="font-mono text-xs font-semibold text-slate-700">{title}</p>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-5 text-slate-700 marker:text-slate-400">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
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
