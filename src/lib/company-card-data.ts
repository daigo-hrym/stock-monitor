import "server-only";

import { DecisionType } from "@/generated/prisma/enums";
import { buildCompanyCard } from "@/domain/company-card";
import { analyzeFinancialSnapshots } from "@/domain/financial-analysis";
import { analyzeThesisGap } from "@/domain/thesis-gap-analysis";
import { prisma } from "@/lib/prisma";

export async function getCompanyCardGalleryItems() {
  const companies = await prisma.company.findMany({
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
            select: {
              decisionPrice: true,
            },
          },
          observationLogs: {
            orderBy: [{ observedAt: "desc" }, { createdAt: "desc" }],
            take: 1,
          },
        },
        orderBy: [{ createdAt: "desc" }],
        take: 1,
      },
    },
    orderBy: [{ name: "asc" }, { ticker: "asc" }],
  });

  return companies.map((company) => {
    const latestDecision = company.investmentDecisions[0] ?? null;
    const latestThesis = company.investmentTheses[0] ?? null;
    const latestObservation = latestThesis?.observationLogs[0] ?? null;
    const financialAnalysis = analyzeFinancialSnapshots(
      company.financialSnapshots,
    );
    const gapAnalysis = analyzeThesisGap({
      snapshots: company.financialSnapshots,
      thesis: latestThesis,
      observation: latestObservation,
    });

    return {
      companyId: company.id,
      snapshotCount: company.financialSnapshots.length,
      isWatchlist:
        latestDecision?.decision === DecisionType.BUY ||
        latestDecision?.decision === DecisionType.MONITOR,
      isDataInsufficient: company.financialSnapshots.length < 2,
      card: buildCompanyCard({
        company: {
          ticker: company.ticker,
          name: company.name,
          exchange: company.exchange,
          industry: company.industry,
        },
        snapshots: company.financialSnapshots,
        financialAnalysis,
        latestDecision,
        hasThesis: Boolean(latestThesis),
        hasObservation: Boolean(latestObservation),
        gapAnalysis,
      }),
    };
  });
}

export type CompanyCardGalleryItem = Awaited<
  ReturnType<typeof getCompanyCardGalleryItems>
>[number];
