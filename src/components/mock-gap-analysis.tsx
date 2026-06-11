import type {
  ThesisGapAnalysisResult,
  ThesisGapAnalysisStatus,
} from "@/domain/thesis-gap-analysis";
import { EmptyState } from "@/components/empty-state";

type MockGapAnalysisProps = {
  results: ThesisGapAnalysisResult[];
  actionLabel: string;
  actionHref: string;
};

const statusConfig: Record<
  ThesisGapAnalysisStatus,
  { badgeClassName: string; cardClassName: string }
> = {
  on_track: {
    badgeClassName: "bg-emerald-100 text-emerald-800",
    cardClassName: "border-emerald-200 bg-emerald-50/40",
  },
  watch: {
    badgeClassName: "bg-cyan-100 text-cyan-800",
    cardClassName: "border-cyan-200 bg-cyan-50/40",
  },
  warning: {
    badgeClassName: "bg-amber-100 text-amber-800",
    cardClassName: "border-amber-200 bg-amber-50/40",
  },
  insufficient_data: {
    badgeClassName: "bg-slate-100 text-slate-500",
    cardClassName: "border-dashed border-slate-300 bg-slate-50",
  },
};

export function MockGapAnalysis({
  results,
  actionLabel,
  actionHref,
}: MockGapAnalysisProps) {
  const hasGapData = results.some(
    (result) => result.status !== "insufficient_data",
  );

  return (
    <section>
      <div>
        <h2 className="text-lg font-semibold text-slate-950">
          Mock Gap Analysis
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
          最新の財務・仮説・観察ログから確認観点を提示します。Mock分析は投資判断を変更せず、最終判断は人間が行います。
        </p>
      </div>

      {!hasGapData ? (
        <div className="mt-4">
          <EmptyState
            title="Gap Analysisに必要な記録が不足しています"
            reason="Financial Snapshot、Investment Thesis、Observation Logを揃えると、当初仮説と現在状況のギャップを確認できます。"
            actionLabel={actionLabel}
            actionHref={actionHref}
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {results.map((result) => {
            const config = statusConfig[result.status];

            return (
              <article
                key={result.id}
                className={`rounded-xl border p-5 ${config.cardClassName}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="font-semibold text-slate-950">
                    {result.title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-1 font-mono text-xs font-medium ${config.badgeClassName}`}
                  >
                    {result.status}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-700">
                  {result.reason}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
