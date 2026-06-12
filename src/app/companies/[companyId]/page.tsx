import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { FinancialSnapshot } from "@/generated/prisma/client";
import { DecisionType } from "@/generated/prisma/enums";
import { CompanyCard } from "@/components/company-card";
import { CompanyCardExplanations } from "@/components/company-card-explanations";
import {
  GapStatusHistorySection,
  ScoreHistorySection,
} from "@/components/company-history-sections";
import { DictionaryHelpLink } from "@/components/dictionary-help-link";
import { EmptyState } from "@/components/empty-state";
import { FormMessage } from "@/components/form-message";
import { InvestmentDecisionSection } from "@/components/investment-decision-section";
import { InvestmentThesisSection } from "@/components/investment-thesis-section";
import { MockGapAnalysis } from "@/components/mock-gap-analysis";
import { MockFinancialAnalysis } from "@/components/mock-financial-analysis";
import { NextActionSummary } from "@/components/next-action-summary";
import { ObservationLogSection } from "@/components/observation-log-section";
import { ResearchMemoSection } from "@/components/research-memo-section";
import { buildCompanyCard } from "@/domain/company-card";
import { analyzeFinancialSnapshots } from "@/domain/financial-analysis";
import { buildCompanyNextAction } from "@/domain/next-action";
import { analyzeThesisGap } from "@/domain/thesis-gap-analysis";
import {
  financialSnapshotFieldGroups,
  formatDecimal,
  formatPeriodEndDate,
} from "@/lib/financial-snapshot";
import { prisma } from "@/lib/prisma";
import { isOpenAIConfigured } from "@/lib/openai";

type CompanyDetailPageProps = {
  params: Promise<{
    companyId: string;
  }>;
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
};

export async function generateMetadata({
  params,
}: CompanyDetailPageProps): Promise<Metadata> {
  const { companyId } = await params;
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { name: true },
  });

  return {
    title: company?.name ?? "Company",
  };
}

export default async function CompanyDetailPage({
  params,
  searchParams,
}: CompanyDetailPageProps) {
  const { companyId } = await params;
  const [company, message] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
      include: {
        financialSnapshots: {
          orderBy: [
            { periodEndDate: "asc" },
            { fiscalYear: "asc" },
            { fiscalPeriod: "asc" },
          ],
        },
        investmentDecisions: {
          include: {
            investmentThesis: {
              select: { id: true },
            },
          },
          orderBy: [{ decisionDate: "desc" }, { createdAt: "desc" }],
        },
        investmentTheses: {
          include: {
            investmentDecision: {
              select: {
                id: true,
                decision: true,
                decisionDate: true,
                decisionPrice: true,
              },
            },
            observationLogs: {
              orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
            },
          },
          orderBy: [{ createdAt: "desc" }],
        },
        observationLogs: {
          include: {
            investmentThesis: {
              select: {
                id: true,
                thesis: true,
                investmentDecision: {
                  select: {
                    decision: true,
                  },
                },
              },
            },
          },
          orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
        },
        scoreHistories: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        gapStatusHistories: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        researchMemos: {
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    searchParams,
  ]);

  if (!company) {
    notFound();
  }

  const analysisResults = analyzeFinancialSnapshots(company.financialSnapshots);
  const eligibleDecisions = company.investmentDecisions.filter(
    (decision) =>
      (decision.decision === DecisionType.BUY ||
        decision.decision === DecisionType.MONITOR) &&
      !decision.investmentThesis,
  );
  const latestThesis = company.investmentTheses[0] ?? null;
  const latestObservation = latestThesis?.observationLogs[0] ?? null;
  const gapAnalysisResults = analyzeThesisGap({
    snapshots: company.financialSnapshots,
    thesis: latestThesis,
    observation: latestObservation,
  });
  const companyCard = buildCompanyCard({
    company: {
      ticker: company.ticker,
      name: company.name,
      exchange: company.exchange,
      industry: company.industry,
    },
    snapshots: company.financialSnapshots,
    financialAnalysis: analysisResults,
    latestDecision: company.investmentDecisions[0] ?? null,
    hasThesis: Boolean(latestThesis),
    hasObservation: Boolean(latestObservation),
    gapAnalysis: gapAnalysisResults,
  });
  const actionState = buildCompanyNextAction({
    companyId: company.id,
    snapshotCount: company.financialSnapshots.length,
    latestDecision: company.investmentDecisions[0] ?? null,
    hasThesis: Boolean(latestThesis),
    latestObservationAt: latestObservation?.observedAt ?? null,
    gapStatus: companyCard.gapStatus,
  });

  return (
    <div className="space-y-10">
      <Link
        href="/companies"
        className="inline-flex text-sm font-medium text-cyan-700 hover:text-cyan-900 hover:underline"
      >
        ← Companiesへ戻る
      </Link>

      <FormMessage error={message.error} success={message.success} />

      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-cyan-700 uppercase">
              {company.ticker} · {company.exchange}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              {company.name}
            </h1>
          </div>
          <Link
            href={`/companies/${company.id}/edit`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Edit Company
          </Link>
        </div>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">industry</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {company.industry || "No data"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">currency</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {company.currency}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">financialSnapshots</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {company.financialSnapshots.length}
            </dd>
          </div>
        </dl>
      </header>

      <NextActionSummary
        nextAction={actionState.nextAction}
        staleness={actionState.staleness}
      />

      <nav
        aria-label="Company detail sections"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
      >
        <SectionLink href="#company-card" label="Company Card" />
        <SectionLink href="#card-explanations" label="Score & Badges" />
        <SectionLink href="#score-history" label="Score History" />
        <SectionLink href="#financials" label="Financials" />
        <SectionLink href="#decision" label="Decision" />
        <SectionLink href="#thesis" label="Thesis" />
        <SectionLink href="#observation" label="Observation" />
        <SectionLink href="#gap-analysis" label="Gap Analysis" />
        <SectionLink href="#gap-history" label="Gap History" />
        <SectionLink href="#research-memos" label="Research Memos" />
        <Link
          href={`/financial-snapshots?companyId=${company.id}`}
          className="rounded-lg bg-slate-950 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Snapshotを登録
        </Link>
      </nav>

      <div id="company-card" className="scroll-mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/60 px-4 py-3">
          <p className="text-sm text-cyan-950">
            Company CardのScoreとBadgeの共通定義はDictionaryで確認できます。
          </p>
          <DictionaryHelpLink label="Open Dictionary" />
        </div>
        <CompanyCard card={companyCard} />
      </div>

      <div id="card-explanations" className="scroll-mt-6">
        <CompanyCardExplanations card={companyCard} />
      </div>

      <div id="score-history" className="scroll-mt-6">
        <ScoreHistorySection
          companyId={company.id}
          histories={company.scoreHistories}
        />
      </div>

      <div id="mock-financial-analysis" className="scroll-mt-6">
        <MockFinancialAnalysis
          results={analysisResults}
          actionHref={`/financial-snapshots?companyId=${company.id}`}
        />
      </div>

      <section id="financials" className="scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Financial trend comparison
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              左から古い決算期、新しい決算期の順に表示します。
            </p>
          </div>
          <Link
            href={`/financial-snapshots?companyId=${company.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
          >
            Snapshotを登録
          </Link>
        </div>

        {company.financialSnapshots.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Financial Snapshotがありません"
              reason="財務推移を比較するには、このCompanyに2期以上のSnapshotを登録してください。"
              actionLabel="Add financial snapshots"
              actionHref={`/financial-snapshots?companyId=${company.id}`}
            />
          </div>
        ) : (
          <>
            {company.financialSnapshots.length < 2 ? (
              <div className="mt-4">
                <EmptyState
                  title="比較に必要なデータが不足しています"
                  reason="現在は1期分のみです。Mock Analysisと財務推移比較には少なくとも2期分が必要です。"
                  actionLabel="Add another financial snapshot"
                  actionHref={`/financial-snapshots?companyId=${company.id}`}
                  compact
                />
              </div>
            ) : null}
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
              <table className="min-w-max border-separate border-spacing-0 text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-20 min-w-64 border-r border-b border-slate-200 bg-slate-100 px-5 py-4 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
                      metric
                    </th>
                    {company.financialSnapshots.map((snapshot) => (
                      <th
                        key={snapshot.id}
                        className="min-w-44 border-b border-slate-200 bg-slate-50 px-5 py-4 text-right"
                      >
                        <span className="block font-semibold text-slate-950">
                          {snapshot.fiscalYear} {snapshot.fiscalPeriod}
                        </span>
                        <span className="mt-1 block text-xs font-normal text-slate-500">
                          {formatPeriodEndDate(snapshot.periodEndDate)}
                        </span>
                        <Link
                          href={`/financial-snapshots/${snapshot.id}/edit`}
                          className="mt-2 inline-flex rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-cyan-700 transition hover:bg-slate-100"
                        >
                          Edit
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {financialSnapshotFieldGroups.map((group) => (
                    <GroupRows
                      key={group.title}
                      group={group}
                      snapshots={company.financialSnapshots}
                    />
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </>
        )}
      </section>

      <div id="decision" className="scroll-mt-6">
        <InvestmentDecisionSection
          companyId={company.id}
          decisions={company.investmentDecisions}
        />
      </div>

      <div id="thesis" className="scroll-mt-6">
        <InvestmentThesisSection
          companyId={company.id}
          eligibleDecisions={eligibleDecisions}
          theses={company.investmentTheses}
        />
      </div>

      <div id="observation" className="scroll-mt-6">
        <ObservationLogSection
          companyId={company.id}
          theses={company.investmentTheses}
          observations={company.observationLogs}
          currency={company.currency}
        />
      </div>

      <div id="gap-analysis" className="scroll-mt-6">
        <MockGapAnalysis
          results={gapAnalysisResults}
          actionLabel={actionState.nextAction.label}
          actionHref={actionState.nextAction.href}
        />
      </div>

      <div id="gap-history" className="scroll-mt-6">
        <GapStatusHistorySection
          companyId={company.id}
          histories={company.gapStatusHistories}
        />
      </div>

      <div id="research-memos" className="scroll-mt-6">
        <ResearchMemoSection
          companyId={company.id}
          memos={company.researchMemos}
          isAIConfigured={isOpenAIConfigured()}
        />
      </div>
    </div>
  );
}

function SectionLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
    >
      {label}
    </a>
  );
}

type GroupRowsProps = {
  group: (typeof financialSnapshotFieldGroups)[number];
  snapshots: FinancialSnapshot[];
};

function GroupRows({ group, snapshots }: GroupRowsProps) {
  return (
    <>
      <tr>
        <th
          colSpan={snapshots.length + 1}
          className="border-b border-slate-200 bg-slate-900 px-5 py-2 text-left text-xs font-semibold tracking-wide text-white"
        >
          {group.title}
        </th>
      </tr>
      {group.fields.map((field) => (
        <tr key={field.name} className="even:bg-slate-50/60">
          <th className="sticky left-0 z-10 border-r border-b border-slate-200 bg-inherit px-5 py-3 text-left font-mono text-xs font-medium text-slate-700">
            {field.label}
          </th>
          {snapshots.map((snapshot) => (
            <td
              key={snapshot.id}
              className="border-b border-slate-200 px-5 py-3 text-right font-mono text-slate-800"
            >
              {formatDecimal(snapshot[field.name])}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
