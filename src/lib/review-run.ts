import "server-only";

import {
  ReviewRunStatus,
  ReviewRunType,
} from "@/generated/prisma/enums";
import {
  previewCurrentCompanyScore,
  previewCurrentGapStatus,
  recordCurrentCompanyScore,
  recordCurrentGapStatus,
} from "@/lib/company-history";
import {
  persistNotificationsForWatchlistItems,
  previewNotificationsForWatchlistItems,
} from "@/lib/persisted-notifications";
import { prisma } from "@/lib/prisma";
import { getWatchlistItems } from "@/lib/watchlist-data";

export type DailyReviewMode = "preview" | "run";
export type DailyReviewActionStatus = "record" | "skip" | "error";

export type DailyReviewCompanyResult = {
  companyId: string;
  ticker: string;
  companyName: string;
  plannedNotifications: number;
  skippedNotifications: number;
  scoreStatus: DailyReviewActionStatus;
  gapStatus: DailyReviewActionStatus;
  errorMessages: string[];
};

export type DailyReviewResult = {
  mode: DailyReviewMode;
  reviewRunId: string | null;
  status: ReviewRunStatus;
  targetCompanyCount: number;
  generatedNotifications: number;
  skippedNotifications: number;
  recordedScores: number;
  skippedScores: number;
  recordedGapStatuses: number;
  skippedGapStatuses: number;
  generatedResearchMemos: number;
  errorCount: number;
  summary: string;
  companies: DailyReviewCompanyResult[];
};

export async function previewDailyReview(): Promise<DailyReviewResult> {
  return processDailyReview("preview");
}

export async function runDailyReview(): Promise<DailyReviewResult> {
  return processDailyReview("run");
}

async function processDailyReview(
  mode: DailyReviewMode,
): Promise<DailyReviewResult> {
  const startedAt = new Date();
  const reviewRunId =
    mode === "run" ? await createReviewRun(startedAt) : null;
  let targetCompanyCount = 0;
  let generatedNotifications = 0;
  let skippedNotifications = 0;
  let recordedScores = 0;
  let skippedScores = 0;
  let recordedGapStatuses = 0;
  let skippedGapStatuses = 0;
  let successfulOperations = 0;
  const errors: string[] = [];
  const companies: DailyReviewCompanyResult[] = [];

  try {
    const watchlistItems = await getWatchlistItems();
    targetCompanyCount = watchlistItems.length;
    const companyResults = new Map<string, DailyReviewCompanyResult>(
      watchlistItems.map((item) => [
        item.company.id,
        {
          companyId: item.company.id,
          ticker: item.company.ticker,
          companyName: item.company.name,
          plannedNotifications: 0,
          skippedNotifications: 0,
          scoreStatus: "skip" as DailyReviewActionStatus,
          gapStatus: "skip" as DailyReviewActionStatus,
          errorMessages: [],
        },
      ]),
    );

    try {
      const notificationResult =
        mode === "preview"
          ? await previewNotificationsForWatchlistItems(watchlistItems)
          : await persistNotificationsForWatchlistItems(watchlistItems);
      generatedNotifications = notificationResult.createdCount;
      skippedNotifications = notificationResult.skippedCount;
      successfulOperations += 1;

      for (const notification of notificationResult.planned) {
        const company = companyResults.get(notification.company.id);
        if (company) {
          company.plannedNotifications += 1;
        }
      }

      for (const notification of notificationResult.skipped) {
        const company = companyResults.get(notification.company.id);
        if (company) {
          company.skippedNotifications += 1;
        }
      }
    } catch {
      errors.push("Notification generation failed.");
      for (const company of companyResults.values()) {
        company.errorMessages.push("Notification evaluation failed.");
      }
    }

    for (const item of watchlistItems) {
      const company = companyResults.get(item.company.id)!;
      const companyLabel = `${item.company.ticker} / ${item.company.name}`;

      try {
        const scoreResult =
          mode === "preview"
            ? await previewCurrentCompanyScore(item.company.id)
            : await recordCurrentCompanyScore(item.company.id);
        const willRecord =
          "willCreate" in scoreResult
            ? scoreResult.willCreate
            : scoreResult.created;
        company.scoreStatus = willRecord ? "record" : "skip";
        recordedScores += willRecord ? 1 : 0;
        skippedScores += willRecord ? 0 : 1;
        successfulOperations += 1;
      } catch {
        company.scoreStatus = "error";
        company.errorMessages.push("Score evaluation failed.");
        errors.push(`Score evaluation failed for ${companyLabel}.`);
      }

      try {
        const gapResult =
          mode === "preview"
            ? await previewCurrentGapStatus(item.company.id)
            : await recordCurrentGapStatus(item.company.id);
        const willRecord =
          "willCreate" in gapResult
            ? gapResult.willCreate
            : gapResult.created;
        company.gapStatus = willRecord ? "record" : "skip";
        recordedGapStatuses += willRecord ? 1 : 0;
        skippedGapStatuses += willRecord ? 0 : 1;
        successfulOperations += 1;
      } catch {
        company.gapStatus = "error";
        company.errorMessages.push("Gap status evaluation failed.");
        errors.push(`Gap status evaluation failed for ${companyLabel}.`);
      }
    }

    companies.push(...companyResults.values());
  } catch {
    errors.push("Watchlist companies could not be loaded.");
  }

  const status = determineReviewRunStatus(
    errors.length,
    successfulOperations,
  );
  const summary = buildReviewSummary({
    mode,
    targetCompanyCount,
    generatedNotifications,
    skippedNotifications,
    recordedScores,
    skippedScores,
    recordedGapStatuses,
    skippedGapStatuses,
    errorCount: errors.length,
  });

  if (mode === "run" && reviewRunId) {
    await prisma.reviewRun.update({
      where: { id: reviewRunId },
      data: {
        status,
        completedAt: new Date(),
        targetCompanyCount,
        generatedNotifications,
        recordedScores,
        recordedGapStatuses,
        generatedResearchMemos: 0,
        summary,
        errorMessage:
          errors.length > 0 ? errors.slice(0, 5).join(" ") : null,
      },
    });
  }

  return {
    mode,
    reviewRunId,
    status,
    targetCompanyCount,
    generatedNotifications,
    skippedNotifications,
    recordedScores,
    skippedScores,
    recordedGapStatuses,
    skippedGapStatuses,
    generatedResearchMemos: 0,
    errorCount: errors.length,
    summary,
    companies,
  };
}

async function createReviewRun(startedAt: Date) {
  const reviewRun = await prisma.reviewRun.create({
    data: {
      runType: ReviewRunType.DAILY,
      status: ReviewRunStatus.FAILED,
      startedAt,
      targetCompanyCount: 0,
      summary: "Daily Review started but has not completed.",
      errorMessage: "The run did not complete.",
    },
    select: { id: true },
  });

  return reviewRun.id;
}

function determineReviewRunStatus(
  errorCount: number,
  successfulOperations: number,
) {
  if (errorCount === 0) {
    return ReviewRunStatus.SUCCESS;
  }

  return successfulOperations > 0
    ? ReviewRunStatus.PARTIAL
    : ReviewRunStatus.FAILED;
}

function buildReviewSummary(input: {
  mode: DailyReviewMode;
  targetCompanyCount: number;
  generatedNotifications: number;
  skippedNotifications: number;
  recordedScores: number;
  skippedScores: number;
  recordedGapStatuses: number;
  skippedGapStatuses: number;
  errorCount: number;
}) {
  const action = input.mode === "preview" ? "予定" : "結果";
  const result = [
    `対象Company ${input.targetCompanyCount}社`,
    `新規Notification ${input.generatedNotifications}件`,
    `Score History ${input.recordedScores}件`,
    `Gap Status History ${input.recordedGapStatuses}件`,
    `重複スキップ ${
      input.skippedNotifications +
      input.skippedScores +
      input.skippedGapStatuses
    }件`,
  ].join("、");

  if (input.targetCompanyCount === 0) {
    return `${action}: ${result}。BUYまたはMONITORのCompanyを登録するとDaily Reviewの対象になります。`;
  }

  if (input.errorCount > 0) {
    return `${action}: ${result}。一部処理を評価できなかったため、Company別サマリを確認してください。`;
  }

  if (input.generatedNotifications > 0) {
    return `${action}: ${result}。NotificationsとNext Actionsから、今日優先して確認する項目を確認してください。`;
  }

  return `${action}: ${result}。新規通知はありません。Next ActionsとObservationの鮮度を確認してください。`;
}
