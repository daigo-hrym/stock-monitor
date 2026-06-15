import "server-only";

import {
  ReviewRunStatus,
  ReviewRunType,
} from "@/generated/prisma/enums";
import {
  recordCurrentCompanyScore,
  recordCurrentGapStatus,
} from "@/lib/company-history";
import { persistNotificationsForWatchlistItems } from "@/lib/persisted-notifications";
import { prisma } from "@/lib/prisma";
import { getWatchlistItems } from "@/lib/watchlist-data";

export type DailyReviewRunResult = {
  reviewRunId: string;
  status: ReviewRunStatus;
  targetCompanyCount: number;
  generatedNotifications: number;
  recordedScores: number;
  recordedGapStatuses: number;
  generatedResearchMemos: number;
  errorCount: number;
  summary: string;
};

export async function runDailyReview(): Promise<DailyReviewRunResult> {
  const startedAt = new Date();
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

  let targetCompanyCount = 0;
  let generatedNotifications = 0;
  let recordedScores = 0;
  let recordedGapStatuses = 0;
  let successfulOperations = 0;
  const errors: string[] = [];

  try {
    const watchlistItems = await getWatchlistItems();
    targetCompanyCount = watchlistItems.length;

    try {
      const notificationResult =
        await persistNotificationsForWatchlistItems(watchlistItems);
      generatedNotifications = notificationResult.createdCount;
      successfulOperations += 1;
    } catch {
      errors.push("Notification generation failed.");
    }

    for (const item of watchlistItems) {
      const companyLabel = `${item.company.ticker} / ${item.company.name}`;

      try {
        const scoreResult = await recordCurrentCompanyScore(item.company.id);
        recordedScores += scoreResult.created ? 1 : 0;
        successfulOperations += 1;
      } catch {
        errors.push(`Score recording failed for ${companyLabel}.`);
      }

      try {
        const gapResult = await recordCurrentGapStatus(item.company.id);
        recordedGapStatuses += gapResult.created ? 1 : 0;
        successfulOperations += 1;
      } catch {
        errors.push(`Gap status recording failed for ${companyLabel}.`);
      }
    }
  } catch {
    errors.push("Watchlist companies could not be loaded.");
  }

  const status = determineReviewRunStatus(
    errors.length,
    successfulOperations,
  );
  const completedAt = new Date();
  const summary = buildReviewSummary({
    targetCompanyCount,
    generatedNotifications,
    recordedScores,
    recordedGapStatuses,
    errorCount: errors.length,
  });
  const errorMessage =
    errors.length > 0 ? errors.slice(0, 5).join(" ") : null;

  await prisma.reviewRun.update({
    where: { id: reviewRun.id },
    data: {
      status,
      completedAt,
      targetCompanyCount,
      generatedNotifications,
      recordedScores,
      recordedGapStatuses,
      generatedResearchMemos: 0,
      summary,
      errorMessage,
    },
  });

  return {
    reviewRunId: reviewRun.id,
    status,
    targetCompanyCount,
    generatedNotifications,
    recordedScores,
    recordedGapStatuses,
    generatedResearchMemos: 0,
    errorCount: errors.length,
    summary,
  };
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
  targetCompanyCount: number;
  generatedNotifications: number;
  recordedScores: number;
  recordedGapStatuses: number;
  errorCount: number;
}) {
  const result = [
    `対象Company ${input.targetCompanyCount}社`,
    `新規Notification ${input.generatedNotifications}件`,
    `Score History ${input.recordedScores}件`,
    `Gap Status History ${input.recordedGapStatuses}件`,
  ].join("、");

  if (input.targetCompanyCount === 0) {
    return `${result}。BUYまたはMONITORのCompanyを登録するとDaily Reviewの対象になります。`;
  }

  if (input.errorCount > 0) {
    return `${result}。一部処理を完了できなかったため、Review Run履歴と各Company詳細を確認してください。`;
  }

  if (input.generatedNotifications > 0) {
    return `${result}。NotificationsとNext Actionsから、今日優先して確認する項目を確認してください。`;
  }

  return `${result}。新規通知はありません。Next ActionsとObservationの鮮度を確認してください。`;
}
