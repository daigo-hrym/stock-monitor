import "server-only";

import { buildCompanyCard } from "@/domain/company-card";
import { analyzeFinancialSnapshots } from "@/domain/financial-analysis";
import {
  analyzeThesisGap,
  summarizeThesisGapStatus,
  type ThesisGapAnalysisResult,
  type ThesisGapAnalysisStatus,
} from "@/domain/thesis-gap-analysis";
import { GapHistoryStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

const gapStatusToDatabase: Record<
  ThesisGapAnalysisStatus,
  GapHistoryStatus
> = {
  on_track: GapHistoryStatus.ON_TRACK,
  watch: GapHistoryStatus.WATCH,
  warning: GapHistoryStatus.WARNING,
  insufficient_data: GapHistoryStatus.INSUFFICIENT_DATA,
};

export type HistoryRecordResult = {
  created: boolean;
  message: string;
};

export async function recordCurrentCompanyScore(
  companyId: string,
): Promise<HistoryRecordResult> {
  const plan = await planCurrentCompanyScore(companyId);

  if (!plan.willCreate) {
    return {
      created: false,
      message: "The same score has already been recorded today.",
    };
  }

  await prisma.companyScoreHistory.create({
    data: plan.data,
  });

  return {
    created: true,
    message: "Current Company Card score was recorded.",
  };
}

export async function previewCurrentCompanyScore(companyId: string) {
  const plan = await planCurrentCompanyScore(companyId);

  return {
    willCreate: plan.willCreate,
    reason: plan.willCreate
      ? "Current Company Card score will be recorded."
      : "The same score has already been recorded today.",
  };
}

export async function recordCurrentGapStatus(
  companyId: string,
): Promise<HistoryRecordResult> {
  const plan = await planCurrentGapStatus(companyId);

  if (!plan.willCreate) {
    return {
      created: false,
      message: "The same gap status has already been recorded today.",
    };
  }

  await prisma.gapStatusHistory.create({
    data: plan.data,
  });

  return {
    created: true,
    message: "Current gap status was recorded.",
  };
}

export async function previewCurrentGapStatus(companyId: string) {
  const plan = await planCurrentGapStatus(companyId);

  return {
    willCreate: plan.willCreate,
    currentStatus: plan.data.currentStatus,
    reason: plan.willCreate
      ? `Current gap status (${formatGapStatus(plan.data.currentStatus)}) will be recorded.`
      : "The same gap status has already been recorded today.",
  };
}

type ScoreValues = {
  growth: number;
  profitability: number;
  cashPower: number;
  safety: number;
  shareholderReturn: number;
  valuation: number;
  quality: number;
  momentum: number;
};

async function planCurrentCompanyScore(companyId: string) {
  const current = await getCurrentCompanyAnalysis(companyId);
  const scores = Object.fromEntries(
    current.companyCard.stats.map((stat) => [stat.key, stat.score]),
  ) as ScoreValues;
  const day = getLocalDayRange(new Date());
  const duplicate = await prisma.companyScoreHistory.findFirst({
    where: {
      companyId,
      createdAt: {
        gte: day.start,
        lt: day.end,
      },
      ...scores,
    },
    select: { id: true },
  });
  const latestSnapshot = current.company.financialSnapshots.at(-1) ?? null;

  return {
    willCreate: !duplicate,
    data: {
      companyId,
      ...scores,
      snapshotFiscalYear: latestSnapshot?.fiscalYear ?? null,
      snapshotFiscalPeriod: latestSnapshot?.fiscalPeriod ?? null,
      reasonSummary: buildScoreReasonSummary(current.companyCard.stats),
    },
  };
}

async function planCurrentGapStatus(companyId: string) {
  const current = await getCurrentCompanyAnalysis(companyId);
  const currentStatus =
    gapStatusToDatabase[summarizeThesisGapStatus(current.gapAnalysis)];
  const summary = buildGapSummary(current.gapAnalysis, currentStatus);
  const keyReasons = buildGapKeyReasons(current.gapAnalysis);
  const investmentThesisId = current.latestThesis?.id ?? null;
  const day = getLocalDayRange(new Date());
  const [duplicate, previous] = await Promise.all([
    prisma.gapStatusHistory.findFirst({
      where: {
        companyId,
        investmentThesisId,
        currentStatus,
        summary,
        createdAt: {
          gte: day.start,
          lt: day.end,
        },
      },
      select: { id: true },
    }),
    prisma.gapStatusHistory.findFirst({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      select: { currentStatus: true },
    }),
  ]);

  return {
    willCreate: !duplicate,
    data: {
      companyId,
      investmentThesisId,
      previousStatus: previous?.currentStatus ?? null,
      currentStatus,
      summary,
      keyReasons,
    },
  };
}

async function getCurrentCompanyAnalysis(companyId: string) {
  const company = await prisma.company.findUnique({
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
        orderBy: [{ decisionDate: "desc" }, { createdAt: "desc" }],
        take: 1,
      },
      investmentTheses: {
        include: {
          investmentDecision: {
            select: { decisionPrice: true },
          },
          observationLogs: {
            orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!company) {
    throw new Error("Company not found.");
  }

  const financialAnalysis = analyzeFinancialSnapshots(
    company.financialSnapshots,
  );
  const latestThesis = company.investmentTheses[0] ?? null;
  const latestObservation = latestThesis?.observationLogs[0] ?? null;
  const gapAnalysis = analyzeThesisGap({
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
    financialAnalysis,
    latestDecision: company.investmentDecisions[0] ?? null,
    hasThesis: Boolean(latestThesis),
    hasObservation: Boolean(latestObservation),
    gapAnalysis,
  });

  return {
    company,
    companyCard,
    latestThesis,
    gapAnalysis,
  };
}

function getLocalDayRange(now: Date) {
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );

  return { start, end };
}

function buildScoreReasonSummary(
  stats: Array<{ label: string; score: number }>,
) {
  const ranked = [...stats].sort((left, right) => right.score - left.score);
  const strongest = ranked
    .slice(0, 2)
    .map((stat) => `${stat.label} ${stat.score}`)
    .join(", ");
  const weakest = ranked
    .slice(-2)
    .reverse()
    .map((stat) => `${stat.label} ${stat.score}`)
    .join(", ");

  return `Strongest: ${strongest}. Review: ${weakest}.`;
}

function buildGapSummary(
  results: ThesisGapAnalysisResult[],
  status: GapHistoryStatus,
) {
  const relevant = getRelevantGapResults(results);
  const topics = relevant
    .slice(0, 2)
    .map((result) => result.title)
    .join(", ");

  return topics
    ? `${formatGapStatus(status)}: ${topics}`
    : `${formatGapStatus(status)}: No analysis result.`;
}

function buildGapKeyReasons(results: ThesisGapAnalysisResult[]) {
  const relevant = getRelevantGapResults(results);

  if (relevant.length === 0) {
    return "No analysis result.";
  }

  return relevant
    .slice(0, 4)
    .map((result) => `${result.title}: ${result.reason}`)
    .join("\n");
}

function getRelevantGapResults(results: ThesisGapAnalysisResult[]) {
  const priorities: ThesisGapAnalysisStatus[] = [
    "warning",
    "watch",
    "on_track",
    "insufficient_data",
  ];

  for (const status of priorities) {
    const matches = results.filter((result) => result.status === status);
    if (matches.length > 0) {
      return matches;
    }
  }

  return [];
}

function formatGapStatus(status: GapHistoryStatus) {
  return status.toLowerCase().replaceAll("_", " ");
}
