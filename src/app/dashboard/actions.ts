"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runDailyReview } from "@/lib/review-run";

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
