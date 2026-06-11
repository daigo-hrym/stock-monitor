import type {
  CompanyCardBadge,
  CompanyCardStatKey,
} from "@/domain/company-card";
import {
  scoreDictionary,
  scoreDictionaryByKey,
} from "@/domain/company-card-dictionary";
import type { ComparisonCompany } from "@/domain/company-comparison";

export type ScoreDifferenceStatus = "available" | "insufficient_data";

export type ScoreDifferenceCompany = {
  companyId: string;
  companyName: string;
  ticker: string;
  score: number;
};

export type ScoreDifferenceExplanation = {
  statKey: CompanyCardStatKey;
  label: string;
  status: ScoreDifferenceStatus;
  strongestCompanies: ScoreDifferenceCompany[];
  weakestCompanies: ScoreDifferenceCompany[];
  scoreSpread: number | null;
  reasonSummary: string[];
  relatedMetrics: string[];
  nextCheck: string;
  insufficientCompanies: string[];
};

export type CompanyBadgeDifference = {
  companyId: string;
  companyName: string;
  ticker: string;
  positiveBadges: CompanyCardBadge[];
  warningBadges: CompanyCardBadge[];
};

export type ComparisonDifferenceExplanation = {
  scores: ScoreDifferenceExplanation[];
  badges: CompanyBadgeDifference[];
};

export function buildComparisonDifferenceExplanation(
  companies: ComparisonCompany[],
): ComparisonDifferenceExplanation {
  return {
    scores: scoreDictionary.map((definition) =>
      buildScoreDifference(companies, definition.key),
    ),
    badges: companies.map((company) => ({
      companyId: company.companyId,
      companyName: company.companyName,
      ticker: company.ticker,
      positiveBadges: company.badges.filter(
        (badge) => badge.type === "positive",
      ),
      warningBadges: company.badges.filter(
        (badge) => badge.type === "warning",
      ),
    })),
  };
}

function buildScoreDifference(
  companies: ComparisonCompany[],
  statKey: CompanyCardStatKey,
): ScoreDifferenceExplanation {
  const definition = scoreDictionaryByKey[statKey];
  const scoredCompanies = companies.flatMap((company) => {
    const stat = company.cardStats.find((item) => item.key === statKey);

    if (!stat || stat.score === 0) {
      return [];
    }

    return [
      {
        company,
        stat,
        summary: {
          companyId: company.companyId,
          companyName: company.companyName,
          ticker: company.ticker,
          score: stat.score,
        },
      },
    ];
  });
  const insufficientCompanies = companies
    .filter((company) => {
      const stat = company.cardStats.find((item) => item.key === statKey);
      return company.snapshotCount < 2 || !stat || stat.score === 0;
    })
    .map((company) => company.companyName);

  if (scoredCompanies.length < 2) {
    return {
      statKey,
      label: definition.name,
      status: "insufficient_data",
      strongestCompanies: [],
      weakestCompanies: [],
      scoreSpread: null,
      reasonSummary: [
        "比較可能なスコアを持つCompanyが2社未満です。",
      ],
      relatedMetrics: definition.relatedMetrics,
      nextCheck: buildNextCheck(definition.relatedMetrics),
      insufficientCompanies,
    };
  }

  const strongestScore = Math.max(
    ...scoredCompanies.map((item) => item.stat.score),
  );
  const weakestScore = Math.min(
    ...scoredCompanies.map((item) => item.stat.score),
  );
  const strongest = scoredCompanies.filter(
    (item) => item.stat.score === strongestScore,
  );
  const weakest = scoredCompanies.filter(
    (item) => item.stat.score === weakestScore,
  );

  return {
    statKey,
    label: definition.name,
    status: "available",
    strongestCompanies: strongest.map((item) => item.summary),
    weakestCompanies: weakest.map((item) => item.summary),
    scoreSpread: strongestScore - weakestScore,
    reasonSummary: buildReasonSummary(strongest, weakest),
    relatedMetrics: definition.relatedMetrics,
    nextCheck: buildNextCheck(definition.relatedMetrics),
    insufficientCompanies,
  };
}

function buildReasonSummary(
  strongest: ScoredCompany[],
  weakest: ScoredCompany[],
) {
  const strongestNames = formatCompanyNames(strongest);
  const weakestNames = formatCompanyNames(weakest);
  const strongestFactors = unique(
    strongest.flatMap((item) => [
      ...item.stat.positiveFactors,
      ...item.stat.neutralFactors,
    ]),
  ).slice(0, 3);
  const weakestFactors = unique(
    weakest.flatMap((item) => [
      ...item.stat.negativeFactors,
      ...item.stat.insufficientDataFactors,
    ]),
  ).slice(0, 3);
  const reasons: string[] = [];

  if (strongestFactors.length > 0) {
    reasons.push(
      `${strongestNames}は、${strongestFactors.join("、")}がスコアを支えています。`,
    );
  } else {
    reasons.push(
      `${strongestNames}が最高スコアですが、明確なpositive要因はありません。neutral要因や構成スコアを確認してください。`,
    );
  }

  if (weakestFactors.length > 0) {
    reasons.push(
      `${weakestNames}は、${weakestFactors.join("、")}が弱いスコアの主因です。`,
    );
  } else {
    reasons.push(
      `${weakestNames}が最低スコアですが、warning要因はありません。構成項目の相対差を確認してください。`,
    );
  }

  return reasons;
}

function buildNextCheck(relatedMetrics: string[]) {
  return `次に${relatedMetrics.join("、")}の推移と、数値差の背景となる決算注記・事業要因を確認してください。`;
}

type ScoredCompany = {
  company: ComparisonCompany;
  stat: ComparisonCompany["cardStats"][number];
  summary: ScoreDifferenceCompany;
};

function formatCompanyNames(companies: ScoredCompany[]) {
  return companies
    .map((item) => `${item.company.ticker} ${item.company.companyName}`)
    .join(" / ");
}

function unique(values: string[]) {
  return [...new Set(values)];
}
