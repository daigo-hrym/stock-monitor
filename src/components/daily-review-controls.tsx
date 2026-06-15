"use client";

import { useActionState } from "react";
import {
  executeDailyReview,
  previewDailyReviewAction,
  type DailyReviewPreviewState,
} from "@/app/dashboard/actions";
import type {
  DailyReviewActionStatus,
  DailyReviewCompanyResult,
} from "@/lib/review-run";

const initialState: DailyReviewPreviewState = {
  status: "idle",
  result: null,
  message: null,
};

export function DailyReviewControls() {
  const [state, previewAction, isPreviewPending] = useActionState(
    previewDailyReviewAction,
    initialState,
  );

  return (
    <section className="space-y-5">
      <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-700 uppercase">
              Local review workflow
            </p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">
              Daily Review
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              BUY / MONITORのWatchlist企業について、Notification候補、
              Company Card Score、Gap Statusをまとめて評価します。
              OpenAI APIは呼び出しません。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <form action={previewAction}>
              <button
                type="submit"
                disabled={isPreviewPending}
                className="rounded-lg border border-cyan-700 bg-white px-5 py-2.5 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-50 disabled:cursor-wait disabled:opacity-50"
              >
                {isPreviewPending
                  ? "Preparing preview..."
                  : "Preview Daily Review"}
              </button>
            </form>
            <RunDailyReviewButton />
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-950">
            <strong>This preview does not change your local database.</strong>{" "}
            ReviewRunも作成されません。
          </p>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
            Run Daily ReviewはNotificationと履歴を保存し、ReviewRunを記録します。
            生成内容は確認観点であり、投資助言ではありません。
          </p>
        </div>
      </div>

      {state.status === "error" ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}
        </p>
      ) : null}

      {state.result ? <DailyReviewPreview result={state.result} /> : null}
    </section>
  );
}

function DailyReviewPreview({
  result,
}: {
  result: NonNullable<DailyReviewPreviewState["result"]>;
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
            Dry Run
          </p>
          <h3 className="mt-2 text-lg font-semibold text-slate-950">
            Daily Review Preview
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {result.summary}
          </p>
        </div>
        <RunDailyReviewButton label="Run this Daily Review" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <PreviewMetric
          label="Target Companies"
          value={result.targetCompanyCount}
        />
        <PreviewMetric
          label="New Notifications"
          value={result.generatedNotifications}
        />
        <PreviewMetric label="Score Records" value={result.recordedScores} />
        <PreviewMetric
          label="Gap Records"
          value={result.recordedGapStatuses}
        />
        <PreviewMetric label="Duplicate Skips" value={totalSkipped} />
      </div>

      {result.errorCount > 0 ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.errorCount}件の評価エラーがあります。Company別サマリを確認してください。
        </p>
      ) : null}

      <div className="mt-6">
        <h4 className="font-semibold text-slate-950">Company plan</h4>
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
          label={`Notifications +${company.plannedNotifications}`}
          status={company.plannedNotifications > 0 ? "record" : "skip"}
        />
        {company.skippedNotifications > 0 ? (
          <PlanBadge
            label={`Notification skips ${company.skippedNotifications}`}
            status="skip"
          />
        ) : null}
        <PlanBadge label="Score" status={company.scoreStatus} />
        <PlanBadge label="Gap Status" status={company.gapStatus} />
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
      {label}: {status}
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
  label = "Run Daily Review",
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
