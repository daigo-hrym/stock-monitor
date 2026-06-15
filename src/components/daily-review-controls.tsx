import { executeDailyReview } from "@/app/dashboard/actions";
import type {
  DailyReviewActionStatus,
  DailyReviewCompanyResult,
  DailyReviewResult,
} from "@/lib/review-run";

export function DailyReviewControls({
  runCount,
  previewResult,
  previewError,
}: {
  runCount: number;
  previewResult: DailyReviewResult | null;
  previewError: string | null;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-950">
              最近のレビュー実行
            </h2>
            <span className="text-sm text-slate-500">{runCount}件</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            現在の実行予定と保存済み履歴を確認
          </p>
        </div>
      </div>

      {previewError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {previewError}
        </p>
      ) : null}

      {previewResult ? <DailyReviewPreview result={previewResult} /> : null}
    </div>
  );
}

function DailyReviewPreview({
  result,
}: {
  result: DailyReviewResult;
}) {
  const totalSkipped =
    result.skippedNotifications +
    result.skippedScores +
    result.skippedGapStatuses;

  return (
    <div className="rounded-xl border border-emerald-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase">
            実行予定
          </p>
          <h3 className="mt-2 text-lg font-semibold text-slate-950">
            Daily Review
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {result.summary}
          </p>
        </div>
        <RunDailyReviewButton />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <PreviewMetric
          label="対象企業"
          value={result.targetCompanyCount}
        />
        <PreviewMetric
          label="新規通知"
          value={result.generatedNotifications}
        />
        <PreviewMetric label="Score記録" value={result.recordedScores} />
        <PreviewMetric
          label="Gap記録"
          value={result.recordedGapStatuses}
        />
        <PreviewMetric label="重複スキップ" value={totalSkipped} />
      </div>

      {result.errorCount > 0 ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.errorCount}件の評価エラーがあります。Company別サマリを確認してください。
        </p>
      ) : null}

      <div className="mt-6">
        <h4 className="font-semibold text-slate-950">企業別の予定</h4>
        {result.companies.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-4 py-5 text-sm text-slate-600">
            BUY / MONITORのWatchlist企業がないため、生成予定はありません。
          </p>
        ) : (
          <div className="mt-3 grid gap-3 xl:grid-cols-2">
            {result.companies.map((company) => (
              <CompanyPreviewCard
                key={company.companyId}
                company={company}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CompanyPreviewCard({
  company,
}: {
  company: DailyReviewCompanyResult;
}) {
  return (
    <article className="rounded-lg border border-slate-200 p-4">
      <p className="font-mono text-xs text-slate-500">
        {company.ticker} · {company.companyName}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <PlanBadge
          label={`通知 +${company.plannedNotifications}`}
          status={company.plannedNotifications > 0 ? "record" : "skip"}
        />
        {company.skippedNotifications > 0 ? (
          <PlanBadge
            label={`通知スキップ ${company.skippedNotifications}`}
            status="skip"
          />
        ) : null}
        <PlanBadge label="Score" status={company.scoreStatus} />
        <PlanBadge label="Gap" status={company.gapStatus} />
      </div>
      {company.errorMessages.length > 0 ? (
        <ul className="mt-3 space-y-1 text-xs leading-5 text-red-700">
          {company.errorMessages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

function PlanBadge({
  label,
  status,
}: {
  label: string;
  status: DailyReviewActionStatus;
}) {
  const styles: Record<DailyReviewActionStatus, string> = {
    record: "bg-emerald-100 text-emerald-800",
    skip: "bg-slate-100 text-slate-600",
    error: "bg-red-100 text-red-800",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      {label}: {statusLabels[status]}
    </span>
  );
}

function PreviewMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function RunDailyReviewButton({
  label = "この内容で実行",
}: {
  label?: string;
}) {
  return (
    <form action={executeDailyReview}>
      <button
        type="submit"
        className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        {label}
      </button>
    </form>
  );
}

const statusLabels: Record<DailyReviewActionStatus, string> = {
  record: "記録予定",
  skip: "スキップ",
  error: "エラー",
};
