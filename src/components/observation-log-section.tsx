import { createObservationLog } from "@/app/companies/[companyId]/actions";
import type { DecisionType } from "@/generated/prisma/enums";
import { EmptyState } from "@/components/empty-state";
import {
  formatDecimal,
  formatPeriodEndDate,
} from "@/lib/financial-snapshot";

type ThesisOption = {
  id: string;
  thesis: string;
  investmentDecision: {
    decision: DecisionType;
    decisionDate: Date;
  };
};

type ObservationRecord = {
  id: string;
  observedAt: Date;
  currentPrice: { toString(): string } | null;
  summary: string;
  financialNotes: string | null;
  priceNotes: string | null;
  newsNotes: string | null;
  humanMemo: string | null;
  investmentThesis: {
    id: string;
    thesis: string;
    investmentDecision: {
      decision: DecisionType;
    };
  };
};

type ObservationLogSectionProps = {
  companyId: string;
  theses: ThesisOption[];
  observations: ObservationRecord[];
  currency: string;
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

const noteFields = [
  {
    name: "financialNotes",
    label: "financialNotes",
    placeholder: "決算・財務指標について確認した変化",
  },
  {
    name: "priceNotes",
    label: "priceNotes",
    placeholder: "株価やバリュエーションについての所見",
  },
  {
    name: "newsNotes",
    label: "newsNotes",
    placeholder: "ニュース、開示、競合環境の変化",
  },
  {
    name: "humanMemo",
    label: "humanMemo",
    placeholder: "人間として残しておきたい判断メモ",
  },
] as const;

export function ObservationLogSection({
  companyId,
  theses,
  observations,
  currency,
}: ObservationLogSectionProps) {
  const createAction = createObservationLog.bind(null, companyId);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">
          Observation Logs
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          投資仮説に対する現在状況を記録します。事実と人間の所見を分けて残してください。
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-slate-950">観察ログを登録</h3>
        {theses.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Observation Logの対象となる仮説がありません"
              reason="経過観察ログはInvestment Thesisに紐づけて記録するため、先に仮説登録が必要です。"
              actionLabel="Register investment thesis"
              actionHref="#thesis"
              compact
            />
          </div>
        ) : (
          <form action={createAction} className="mt-5 grid gap-4">
            <div className="grid gap-4 md:grid-cols-3">
              <label className="text-sm font-medium text-slate-700">
                investmentThesis
                <select
                  className={inputClassName}
                  name="investmentThesisId"
                  defaultValue=""
                  required
                >
                  <option value="" disabled>
                    投資仮説を選択
                  </option>
                  {theses.map((thesis) => (
                    <option key={thesis.id} value={thesis.id}>
                      {thesis.investmentDecision.decision} /{" "}
                      {formatPeriodEndDate(
                        thesis.investmentDecision.decisionDate,
                      )}{" "}
                      / {truncate(thesis.thesis, 40)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                observedAt
                <input
                  className={inputClassName}
                  name="observedAt"
                  type="date"
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                currentPrice ({currency})
                <input
                  className={inputClassName}
                  name="currentPrice"
                  type="number"
                  step="any"
                  placeholder="空欄可"
                />
              </label>
            </div>

            <label className="text-sm font-medium text-slate-700">
              summary
              <textarea
                className={inputClassName}
                name="summary"
                rows={4}
                maxLength={3000}
                placeholder="今回の観察で確認した重要な変化"
                required
              />
            </label>

            <div className="grid gap-4 xl:grid-cols-2">
              {noteFields.map((field) => (
                <label
                  key={field.name}
                  className="text-sm font-medium text-slate-700"
                >
                  {field.label}
                  <textarea
                    className={inputClassName}
                    name={field.name}
                    rows={4}
                    maxLength={3000}
                    placeholder={field.placeholder}
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-fit"
            >
              観察ログを保存
            </button>
          </form>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-950">観察履歴</h3>
          <span className="text-sm text-slate-500">
            {observations.length}件
          </span>
        </div>

        {observations.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="Observation Logがありません"
              reason="当初仮説と現在状況の変化を追うため、最初の観察ログを追加してください。"
              actionLabel="Add observation log"
              actionHref="#observation"
              compact
            />
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            {observations.map((observation) => (
              <article
                key={observation.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-800">
                      {observation.investmentThesis.investmentDecision.decision}
                    </span>
                    <time className="text-sm text-slate-500">
                      {formatPeriodEndDate(observation.observedAt)}
                    </time>
                  </div>
                  <span className="font-mono text-sm text-slate-700">
                    currentPrice: {formatDecimal(observation.currentPrice)}
                    {observation.currentPrice ? ` ${currency}` : ""}
                  </span>
                </div>

                <p className="mt-4 text-xs text-slate-500">
                  thesis: {truncate(observation.investmentThesis.thesis, 100)}
                </p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                  {observation.summary}
                </p>

                <dl className="mt-5 grid gap-4 xl:grid-cols-2">
                  {noteFields.map((field) => {
                    const value = observation[field.name];
                    return value ? (
                      <div key={field.name}>
                        <dt className="font-mono text-xs text-slate-500">
                          {field.label}
                        </dt>
                        <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                          {value}
                        </dd>
                      </div>
                    ) : null;
                  })}
                </dl>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function truncate(value: string, maxLength: number) {
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 1)}…`
    : value;
}
