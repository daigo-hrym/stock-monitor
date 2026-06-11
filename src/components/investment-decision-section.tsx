import { createInvestmentDecision } from "@/app/companies/[companyId]/actions";
import { DecisionType } from "@/generated/prisma/enums";
import { EmptyState } from "@/components/empty-state";
import { formatDecimal, formatPeriodEndDate } from "@/lib/financial-snapshot";

type DecisionRecord = {
  id: string;
  decision: DecisionType;
  decisionDate: Date;
  decisionPrice: { toString(): string } | null;
  reason: string;
  currency: string | null;
};

type InvestmentDecisionSectionProps = {
  companyId: string;
  decisions: DecisionRecord[];
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

const decisionStyles: Record<DecisionType, string> = {
  BUY: "bg-emerald-100 text-emerald-800",
  MONITOR: "bg-cyan-100 text-cyan-800",
  PASS: "bg-slate-200 text-slate-700",
  EXIT: "bg-amber-100 text-amber-800",
};

export function InvestmentDecisionSection({
  companyId,
  decisions,
}: InvestmentDecisionSectionProps) {
  const createAction = createInvestmentDecision.bind(null, companyId);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">
          Investment Decision
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          AIは最終投資判断を行いません。BUY / MONITOR / PASS / EXITは人間が決定します。
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-slate-950">判断を登録</h3>
        <form action={createAction} className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            decision
            <select
              className={inputClassName}
              name="decision"
              defaultValue={DecisionType.MONITOR}
              required
            >
              {Object.values(DecisionType).map((decision) => (
                <option key={decision} value={decision}>
                  {decision}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            decisionDate
            <input
              className={inputClassName}
              name="decisionDate"
              type="date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            decisionPrice
            <input
              className={inputClassName}
              name="decisionPrice"
              type="number"
              step="any"
              placeholder="空欄可"
            />
          </label>
          <label className="text-sm font-medium text-slate-700 md:col-span-2">
            reason
            <textarea
              className={inputClassName}
              name="reason"
              rows={4}
              maxLength={3000}
              placeholder="判断根拠、確認した事実、残っている不確実性"
              required
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 md:w-fit"
          >
            判断を保存
          </button>
        </form>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-950">判断履歴</h3>
          <span className="text-sm text-slate-500">{decisions.length}件</span>
        </div>
        {decisions.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="Investment Decisionがありません"
              reason="財務推移と分析結果を確認した後、人間がBUY / MONITOR / PASS / EXITを判断します。"
              actionLabel="Register investment decision"
              actionHref="#decision"
              compact
            />
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {decisions.map((decision) => (
              <article
                key={decision.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${decisionStyles[decision.decision]}`}
                  >
                    {decision.decision}
                  </span>
                  <time className="text-sm text-slate-500">
                    {formatPeriodEndDate(decision.decisionDate)}
                  </time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {decision.reason}
                </p>
                <p className="mt-3 font-mono text-xs text-slate-500">
                  decisionPrice: {formatDecimal(decision.decisionPrice)}
                  {decision.currency ? ` ${decision.currency}` : ""}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
