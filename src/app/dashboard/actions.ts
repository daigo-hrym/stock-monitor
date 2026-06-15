"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  previewDailyReview,
  runDailyReview,
  type DailyReviewResult,
} from "@/lib/review-run";
import { persistCurrentNotifications } from "@/lib/persisted-notifications";
import { prisma } from "@/lib/prisma";

export type DailyReviewPreviewState = {
  status: "idle" | "success" | "error";
  result: DailyReviewResult | null;
  message: string | null;
};

export async function previewDailyReviewAction(
  previousState: DailyReviewPreviewState,
): Promise<DailyReviewPreviewState> {
  void previousState;

  try {
    const result = await previewDailyReview();

    return {
      status: "success",
      result,
      message: null,
    };
  } catch {
    return {
      status: "error",
      result: null,
      message:
        "Daily Review Previewを作成できませんでした。Watchlistとデータベース状態を確認してください。",
    };
  }
}

export async function executeDailyReview() {
  let summary: string;

  try {
    const result = await runDailyReview();
    summary = result.summary;
  } catch {
    redirect(
      `/dashboard?error=${encodeURIComponent(
        "Daily Reviewを完了できませんでした。Review Run履歴とデータベース状態を確認してください。",
      )}`,
    );
  }

  revalidatePath("/dashboard");
  revalidatePath("/notifications");
  revalidatePath("/watchlist");
  revalidatePath("/", "layout");

  redirect(`/dashboard?success=${encodeURIComponent(summary)}`);
}

export async function generateDashboardNotifications() {
  const result = await persistCurrentNotifications();

  revalidateDashboardNotifications();
  redirect(
    `/dashboard?success=${encodeURIComponent(
      `${result.createdCount}件を保存し、${result.skippedCount}件の重複をスキップしました。`,
    )}`,
  );
}

export async function markAllDashboardNotificationsAsRead() {
  const result = await prisma.notification.updateMany({
    where: { isRead: false },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  revalidateDashboardNotifications();
  redirect(
    `/dashboard?success=${encodeURIComponent(
      `${result.count}件を既読にしました。`,
    )}`,
  );
}

function revalidateDashboardNotifications() {
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
