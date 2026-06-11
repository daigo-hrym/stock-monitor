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

function redirectEditWithError(themeId: string, message: string): never {
  redirect(
    `/research-themes/${themeId}/edit?error=${encodeURIComponent(message)}`,
  );
}

function parseResearchThemeInput(formData: FormData) {
  const title = getRequiredText(formData, "title");
  const purpose = getRequiredText(formData, "purpose");
  const searchCriteria = getRequiredText(formData, "searchCriteria");
  const status = getRequiredText(formData, "status");

  if (!title || !purpose || !searchCriteria || !status) {
    return { ok: false, error: "すべての項目を入力してください。" } as const;
  }

  if (
    title.length > 120 ||
    purpose.length > 1000 ||
    searchCriteria.length > 2000
  ) {
    return { ok: false, error: "入力値が長すぎます。" } as const;
  }

  if (!allowedStatuses.has(status)) {
    return { ok: false, error: "無効なステータスです。" } as const;
  }

  return {
    ok: true,
    data: {
      title,
      purpose,
      searchCriteria,
      status: status as ResearchThemeStatus,
    },
  } as const;
}

export async function createResearchTheme(formData: FormData) {
  const parsed = parseResearchThemeInput(formData);

  if (!parsed.ok) {
    redirectWithMessage("error", parsed.error);
  }

  const existingTheme = await prisma.researchTheme.findUnique({
    where: { title: parsed.data.title },
    select: { id: true },
  });

  if (existingTheme) {
    redirectWithMessage("error", "同じタイトルの調査テーマが既にあります。");
  }

  await prisma.researchTheme.create({
    data: parsed.data,
  });

  revalidateResearchPages();
  redirectWithMessage("success", "調査テーマを登録しました。");
}

export async function updateResearchTheme(
  themeId: string,
  formData: FormData,
) {
  const theme = await prisma.researchTheme.findUnique({
    where: { id: themeId },
    select: { id: true },
  });

  if (!theme) {
    redirectWithMessage("error", "編集対象のResearch Themeが見つかりません。");
  }

  const parsed = parseResearchThemeInput(formData);

  if (!parsed.ok) {
    redirectEditWithError(themeId, parsed.error);
  }

  const duplicate = await prisma.researchTheme.findFirst({
    where: {
      title: parsed.data.title,
      id: { not: themeId },
    },
    select: { id: true },
  });

  if (duplicate) {
    redirectEditWithError(
      themeId,
      "同じタイトルの調査テーマが既にあります。",
    );
  }

  await prisma.researchTheme.update({
    where: { id: themeId },
    data: parsed.data,
  });

  revalidateResearchPages();
  redirectWithMessage("success", "Research Themeを更新しました。");
}

export async function deleteResearchTheme(themeId: string) {
  const theme = await prisma.researchTheme.findUnique({
    where: { id: themeId },
    select: {
      id: true,
      _count: {
        select: {
          companies: true,
        },
      },
    },
  });

  if (!theme) {
    redirectWithMessage("error", "削除対象のResearch Themeが見つかりません。");
  }

  if (theme._count.companies > 0) {
    redirectWithMessage(
      "error",
      "関連Companyがあるため削除できません。先にCompanyとの関連を解除してください。",
    );
  }

  await prisma.researchTheme.delete({
    where: { id: themeId },
  });

  revalidateResearchPages();
  redirectWithMessage("success", "Research Themeを削除しました。");
}

function revalidateResearchPages() {
  revalidatePath("/research-themes");
  revalidatePath("/dashboard");
}
