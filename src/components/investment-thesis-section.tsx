import { createInvestmentThesis } from "@/app/companies/[companyId]/actions";
import type { DecisionType } from "@/generated/prisma/enums";
import { EmptyState } from "@/components/empty-state";
import { formatPeriodEndDate } from "@/lib/financial-snapshot";

type EligibleDecision = {
  id: string;
  decision: DecisionType;
  decisionDate: Date;
};

type ThesisRecord = {
  id: string;
  thesis: string;
  expectedScenario: string;
  riskScenario: string;
  exitStrategy: string;
  profitTakingCondition: string;
  lossCutCondition: string;
  thesisBreakCondition: string;
  watchKpis: string;
  createdAt: Date;
  investmentDecision: EligibleDecision;
};

type InvestmentThesisSectionProps = {
  companyId: string;
  eligibleDecisions: EligibleDecision[];
  theses: ThesisRecord[];
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

const fields = [
  {
    name: "thesis",
    label: "thesis",
    placeholder: "この企業へ投資する中心的な仮説",
  },
  {
    name: "expectedScenario",
    label: "expectedScenario",
    placeholder: "仮説が順調に進んだ場合のシナリオ",
  },
  {
    name: "riskScenario",
    label: "riskScenario",
    placeholder: "想定すべき下振れ・失敗シナリオ",
  },
  {
    name: "exitStrategy",
    label: "exitStrategy",
    placeholder: "保有を終了する基本方針",
  },
  {
    name: "profitTakingCondition",
    label: "profitTakingCondition",
    placeholder: "利益確定を検討する条件",
  },
  {
    name: "lossCutCondition",
    label: "lossCutCondition",
    placeholder: "損切りを検討する条件",
  },
  {
    name: "thesisBreakCondition",
    label: "thesisBreakCondition",
    placeholder: "当初仮説が崩れたと判断する条件",
  },
  {
    name: "watchKpis",
    label: "watchKpis",
    placeholder: "継続観察するKPIを列挙",
  },
] as const;

export function InvestmentThesisSection({
  companyId,
  eligibleDecisions,
  theses,
}: InvestmentThesisSectionProps) {
  const createAction = createInvestmentThesis.bind(null, companyId);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">
          Investment Thesis
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          BUYまたはMONITORの判断に対して、期待・リスク・撤退条件・観察KPIを記録します。
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-slate-950">仮説を登録</h3>
        {eligibleDecisions.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="仮説を登録できる判断がありません"
              reason="Investment Thesisは、仮説未登録のBUYまたはMONITOR判断に紐づけて登録します。"
              actionLabel="Register investment decision"
              actionHref="#decision"
              compact
            />
          </div>
        ) : (
          <form action={createAction} className="mt-5 grid gap-4">
            <label className="text-sm font-medium text-slate-700">
              investmentDecision
              <select
                className={inputClassName}
                name="investmentDecisionId"
                defaultValue=""
                required
              >
                <option value="" disabled>
                  判断を選択
                </option>
                {eligibleDecisions.map((decision) => (
                  <option key={decision.id} value={decision.id}>
                    {decision.decision} /{" "}
                    {formatPeriodEndDate(decision.decisionDate)}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-4 xl:grid-cols-2">
              {fields.map((field) => (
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
                    required
                  />
                </label>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-fit"
            >
              仮説を保存
            </button>
          </form>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-950">仮説履歴</h3>
          <span className="text-sm text-slate-500">{theses.length}件</span>
        </div>
        {theses.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="Investment Thesisがありません"
              reason="BUYまたはMONITOR判断に対して、期待シナリオ、リスク、撤退条件、観察KPIを登録してください。"
              actionLabel="Register investment thesis"
              actionHref="#thesis"
              compact
            />
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            {theses.map((thesis) => (
              <article
                key={thesis.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-semibold text-cyan-800">
                    {thesis.investmentDecision.decision}
                  </span>
                  <time className="text-sm text-slate-500">
                    {formatPeriodEndDate(thesis.createdAt)}
                  </time>
                </div>
                <dl className="mt-5 grid gap-5 xl:grid-cols-2">
                  {fields.map((field) => (
                    <div key={field.name}>
                      <dt className="font-mono text-xs text-slate-500">
                        {field.label}
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {thesis[field.name]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
