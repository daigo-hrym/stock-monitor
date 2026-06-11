"use client";

import { useMemo, useState } from "react";
import type {
  BadgeDictionaryEntry,
  DictionaryBadgeType,
  ScoreDictionaryEntry,
} from "@/domain/company-card-dictionary";

type DictionaryBrowserProps = {
  scores: ScoreDictionaryEntry[];
  badges: BadgeDictionaryEntry[];
  initialSection?: DictionarySection;
};

type DictionarySection = "scores" | "badges";
type BadgeFilter = "all" | DictionaryBadgeType;

const badgeStyles: Record<DictionaryBadgeType, string> = {
  positive: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
};

export function DictionaryBrowser({
  scores,
  badges,
  initialSection = "scores",
}: DictionaryBrowserProps) {
  const [section, setSection] = useState<DictionarySection>(initialSection);
  const [query, setQuery] = useState("");
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>("all");
  const normalizedQuery = query.trim().toLowerCase();

  const filteredScores = useMemo(
    () =>
      scores.filter((score) =>
        matchesQuery(
          [
            score.name,
            score.shortDescription,
            score.whatItMeasures,
            ...score.relatedMetrics,
            ...score.positiveSignals,
            ...score.warningSignals,
          ],
          normalizedQuery,
        ),
      ),
    [normalizedQuery, scores],
  );
  const filteredBadges = useMemo(
    () =>
      badges.filter(
        (badge) =>
          (badgeFilter === "all" || badge.type === badgeFilter) &&
          matchesQuery(
            [
              badge.name,
              badge.description,
              badge.whenItAppears,
              badge.nextCheck,
              ...badge.relatedMetrics,
            ],
            normalizedQuery,
          ),
      ),
    [badgeFilter, badges, normalizedQuery],
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <label className="min-w-64 flex-1">
            <span className="text-sm font-medium text-slate-700">
              Search dictionary
            </span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Growth, FCF, PER, Cash Engine..."
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
            />
          </label>

          <div>
            <p className="text-sm font-medium text-slate-700">Section</p>
            <div className="mt-2 flex rounded-lg border border-slate-300 p-1">
              <SectionButton
                active={section === "scores"}
                onClick={() => setSection("scores")}
              >
                Scores ({filteredScores.length})
              </SectionButton>
              <SectionButton
                active={section === "badges"}
                onClick={() => setSection("badges")}
              >
                Badges ({filteredBadges.length})
              </SectionButton>
            </div>
          </div>
        </div>

        {section === "badges" ? (
          <div className="mt-5 flex flex-wrap gap-2">
            {(["all", "positive", "warning", "neutral"] as const).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setBadgeFilter(type)}
                  className={`rounded-full border px-3 py-1.5 font-mono text-xs font-medium transition ${
                    badgeFilter === type
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {type}
                </button>
              ),
            )}
          </div>
        ) : null}
      </section>

      {section === "scores" ? (
        filteredScores.length > 0 ? (
          <div className="grid gap-5 xl:grid-cols-2">
            {filteredScores.map((score) => (
              <ScoreDictionaryCard key={score.key} score={score} />
            ))}
          </div>
        ) : (
          <DictionaryEmptyState />
        )
      ) : filteredBadges.length > 0 ? (
        <div className="grid gap-5 xl:grid-cols-2">
          {filteredBadges.map((badge) => (
            <BadgeDictionaryCard key={badge.id} badge={badge} />
          ))}
        </div>
      ) : (
        <DictionaryEmptyState />
      )}
    </div>
  );
}

function ScoreDictionaryCard({ score }: { score: ScoreDictionaryEntry }) {
  return (
    <article
      id={`score-${score.key}`}
      className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <p className="font-mono text-xs text-cyan-700">Financial Stat</p>
      <h2 className="mt-1 text-xl font-semibold text-slate-950">
        {score.name}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {score.shortDescription}
      </p>

      <DictionaryText label="What it measures" value={score.whatItMeasures} />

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
      <ul className="mt-2 space-y-2 text-sm leading-5 text-slate-700">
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

function SectionButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-slate-950 text-white"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function DictionaryEmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8">
      <h2 className="font-semibold text-slate-950">No matching definitions</h2>
      <p className="mt-2 text-sm text-slate-600">
        検索キーワードまたはBadge typeフィルターを変更してください。
      </p>
    </div>
  );
}

function matchesQuery(values: string[], query: string) {
  if (!query) {
    return true;
  }

  return values.some((value) => value.toLowerCase().includes(query));
}
