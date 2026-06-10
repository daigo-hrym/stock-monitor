"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ResearchThemeStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

const allowedStatuses = new Set<string>(Object.values(ResearchThemeStatus));

function getRequiredText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function redirectWithMessage(type: "error" | "success", message: string): never {
  redirect(`/research-themes?${type}=${encodeURIComponent(message)}`);
}

export async function createResearchTheme(formData: FormData) {
  const title = getRequiredText(formData, "title");
  const purpose = getRequiredText(formData, "purpose");
  const searchCriteria = getRequiredText(formData, "searchCriteria");
  const status = getRequiredText(formData, "status");

  if (!title || !purpose || !searchCriteria || !status) {
    redirectWithMessage("error", "すべての項目を入力してください。");
  }

  if (
    title.length > 120 ||
    purpose.length > 1000 ||
    searchCriteria.length > 2000
  ) {
    redirectWithMessage("error", "入力値が長すぎます。");
  }

  if (!allowedStatuses.has(status)) {
    redirectWithMessage("error", "無効なステータスです。");
  }

  const existingTheme = await prisma.researchTheme.findUnique({
    where: { title },
    select: { id: true },
  });

  if (existingTheme) {
    redirectWithMessage("error", "同じタイトルの調査テーマが既にあります。");
  }

  await prisma.researchTheme.create({
    data: {
      title,
      purpose,
      searchCriteria,
      status: status as ResearchThemeStatus,
    },
  });

  revalidatePath("/research-themes");
  redirectWithMessage("success", "調査テーマを登録しました。");
}
