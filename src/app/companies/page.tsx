import type { Metadata } from "next";
import Link from "next/link";
import { createCompany, deleteCompany } from "./actions";
import { DecisionType } from "@/generated/prisma/enums";
import { CollapsibleForm } from "@/components/collapsible-form";
import { ConfirmedDeleteButton } from "@/components/confirmed-delete-button";
import { EmptyState } from "@/components/empty-state";
import { FormMessage } from "@/components/form-message";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Companies",
};

type CompaniesPageProps = {
  searchParams: Promise<{
    add?: string;
    error?: string;
    success?: string;
  }>;
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

export default async function CompaniesPage({
  searchParams,
}: CompaniesPageProps) {
  const [companies, message] = await Promise.all([
    prisma.company.findMany({
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
      include: {
        investmentDecisions: {
          orderBy: [{ decisionDate: "desc" }, { createdAt: "desc" }],
          take: 1,
          select: {
            decision: true,
          },
        },
        _count: {
          select: {
            financialSnapshots: true,
          },
        },
      },
    }),
    searchParams,
  ]);

  return (
    <div className="space-y-8">
      <FormMessage error={message.error} success={message.success} />

      <CollapsibleForm
        buttonLabel="Add Company"
        title="会社を登録"
        defaultOpen={message.add === "company"}
      >
        <form action={createCompany} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            証券コード *
            <input
              className={inputClassName}
              name="ticker"
              placeholder="7203"
              maxLength={20}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            会社名 *
            <input
              className={inputClassName}
              name="name"
              placeholder="トヨタ自動車"
              maxLength={120}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            市場 *
            <input
              className={inputClassName}
              name="exchange"
              placeholder="TSE"
              maxLength={40}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            業種 *
            <input
              className={inputClassName}
              name="industry"
              placeholder="輸送用機器"
              maxLength={80}
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            通貨 *
            <input
              className={inputClassName}
              name="currency"
              placeholder="JPY"
              defaultValue="JPY"
              maxLength={3}
              required
            />
          </label>
          <div className="flex justify-start pt-2 md:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              会社を登録
            </button>
          </div>
        </form>
      </CollapsibleForm>

      <section>
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-950">会社一覧</h2>
          <span className="text-sm text-slate-500">{companies.length}件</span>
        </div>

        {companies.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="会社がまだありません"
              reason="分析対象の企業を登録すると財務データや投資判断を管理可能"
              actionLabel="最初の会社を登録"
              actionHref="/companies?add=company"
            />
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">証券コード</th>
                    <th className="px-5 py-3">会社名</th>
                    <th className="px-5 py-3">市場</th>
                    <th className="px-5 py-3">業種</th>
                    <th className="px-5 py-3">通貨</th>
                    <th className="px-5 py-3">投資判断</th>
                    <th className="px-5 py-3">登録済決算数</th>
                    <th className="px-5 py-3">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {companies.map((company) => (
                    <tr key={company.id}>
                      <td className="px-5 py-4 font-medium text-slate-950">
                        <Link
                          href={`/companies/${company.id}`}
                          className="underline decoration-cyan-300 underline-offset-4"
                          style={{ color: "#007492" }}
                        >
                          {company.ticker}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        <Link
                          href={`/companies/${company.id}`}
                          className="font-medium underline decoration-cyan-300 underline-offset-4"
                          style={{ color: "#007492" }}
                        >
                          {company.name}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {company.exchange}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {company.industry}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {company.currency}
                      </td>
                      <td className="px-5 py-4">
                        <DecisionBadge
                          decision={
                            company.investmentDecisions[0]?.decision ?? null
                          }
                        />
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {company._count.financialSnapshots}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/companies/${company.id}/edit`}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            編集
                          </Link>
                          <ConfirmedDeleteButton
                            action={deleteCompany.bind(null, company.id)}
                            confirmationMessage={`${company.ticker} / ${company.name} を削除します。関連データがある場合は削除できません。`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function DecisionBadge({ decision }: { decision: DecisionType | null }) {
  const displayDecision =
    decision === DecisionType.BUY
      ? "BUY"
      : decision === DecisionType.MONITOR
        ? "MONITOR"
        : decision
          ? "OTHER"
          : "未登録";
  const styles =
    decision === DecisionType.BUY
      ? "bg-emerald-100 text-emerald-800"
      : decision === DecisionType.MONITOR
        ? "bg-cyan-100 text-cyan-800"
        : "bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles}`}
      title={
        decision && displayDecision === "OTHER"
          ? `Latest decision: ${decision}`
          : undefined
      }
    >
      {displayDecision}
    </span>
  );
}
