import type {
  FinancialAnalysisResult,
  FinancialAnalysisStatus,
} from "@/domain/financial-analysis";
import { EmptyState } from "@/components/empty-state";

type MockFinancialAnalysisProps = {
  results: FinancialAnalysisResult[];
  actionHref: string;
};

const statusConfig: Record<
  FinancialAnalysisStatus,
  { label: string; badgeClassName: string; cardClassName: string }
> = {
  positive: {
    label: "positive",
    badgeClassName: "bg-emerald-100 text-emerald-800",
    cardClassName: "border-emerald-200 bg-emerald-50/40",
  },
  neutral: {
    label: "neutral",
    badgeClassName: "bg-slate-200 text-slate-700",
    cardClassName: "border-slate-200 bg-white",
  },
  warning: {
    label: "warning",
    badgeClassName: "bg-amber-100 text-amber-800",
    cardClassName: "border-amber-200 bg-amber-50/40",
  },
  insufficient_data: {
    label: "insufficient_data",
    badgeClassName: "bg-slate-100 text-slate-500",
    cardClassName: "border-dashed border-slate-300 bg-slate-50",
  },
};

export function MockFinancialAnalysis({
  results,
  actionHref,
}: MockFinancialAnalysisProps) {
  const hasAnalysisData = results.some(
    (result) => result.status !== "insufficient_data",
  );

  return (
    <section>
      <div>
        <h2 className="text-lg font-semibold text-slate-950">Mock Analysis</h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
          登録済みのFinancial Snapshotをルールベースで比較した参考情報です。最終的な投資判断は行いません。
        </p>
      </div>

      {!hasAnalysisData ? (
        <div className="mt-4">
          <EmptyState
            title="Mock Analysisに必要なデータが不足しています"
            reason="財務指標の増減や整合性を分析するには、比較可能なFinancial Snapshotを2期以上登録してください。"
            actionLabel="Add at least two financial snapshots"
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
                    {config.label}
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
