"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DecisionType } from "@/generated/prisma/enums";
import { Prisma } from "@/generated/prisma/client";
import {
  recordCurrentCompanyScore as saveCurrentCompanyScore,
  recordCurrentGapStatus as saveCurrentGapStatus,
} from "@/lib/company-history";
import {
  createManualResearchMemo as saveManualResearchMemo,
  generateAIResearchMemo,
  ResearchMemoGenerationError,
} from "@/lib/research-memo";
import {
  OpenAIAuthenticationError,
  OpenAIConfigurationError,
  OpenAIModelUnavailableError,
  OpenAIRequestError,
} from "@/lib/openai";
import { prisma } from "@/lib/prisma";

const allowedDecisions = new Set<string>(Object.values(DecisionType));

function getText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function redirectWithMessage(
  companyId: string,
  type: "error" | "success",
  message: string,
): never {
  redirect(`/companies/${companyId}?${type}=${encodeURIComponent(message)}`);
}

function parseOptionalDecimal(value: string) {
  if (!value) {
    return null;
  }

  try {
    return new Prisma.Decimal(value);
  } catch {
    return undefined;
  }
}

export async function createInvestmentDecision(
  companyId: string,
  formData: FormData,
) {
  const decision = getText(formData, "decision");
  const decisionDateText = getText(formData, "decisionDate");
  const decisionPrice = parseOptionalDecimal(
    getText(formData, "decisionPrice"),
  );
  const reason = getText(formData, "reason");

  if (!allowedDecisions.has(decision)) {
    redirectWithMessage(companyId, "error", "投資判断が無効です。");
  }

  if (!decisionDateText || !reason) {
    redirectWithMessage(
      companyId,
      "error",
      "判断日と判断理由を入力してください。",
    );
  }

  if (reason.length > 3000) {
    redirectWithMessage(companyId, "error", "判断理由が長すぎます。");
  }

  if (decisionPrice === undefined) {
    redirectWithMessage(companyId, "error", "判断価格が無効です。");
  }

  const decisionDate = new Date(`${decisionDateText}T00:00:00.000Z`);
  if (Number.isNaN(decisionDate.getTime())) {
    redirectWithMessage(companyId, "error", "判断日が無効です。");
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, currency: true },
  });

  if (!company) {
    redirectWithMessage(companyId, "error", "会社が見つかりません。");
  }

  await prisma.investmentDecision.create({
    data: {
      companyId,
      decision: decision as DecisionType,
      decisionDate,
      decisionPrice,
      reason,
      currency: decisionPrice === null ? null : company.currency,
    },
  });

  revalidatePath(`/companies/${companyId}`);
  redirectWithMessage(companyId, "success", "投資判断を登録しました。");
}

export async function createInvestmentThesis(
  companyId: string,
  formData: FormData,
) {
  const investmentDecisionId = getText(formData, "investmentDecisionId");
  const fields = {
    thesis: getText(formData, "thesis"),
    expectedScenario: getText(formData, "expectedScenario"),
    riskScenario: getText(formData, "riskScenario"),
    exitStrategy: getText(formData, "exitStrategy"),
    profitTakingCondition: getText(formData, "profitTakingCondition"),
    lossCutCondition: getText(formData, "lossCutCondition"),
    thesisBreakCondition: getText(formData, "thesisBreakCondition"),
    watchKpis: getText(formData, "watchKpis"),
  };

  if (!investmentDecisionId || Object.values(fields).some((value) => !value)) {
    redirectWithMessage(
      companyId,
      "error",
      "投資仮説のすべての項目を入力してください。",
    );
  }

  if (Object.values(fields).some((value) => value.length > 3000)) {
    redirectWithMessage(companyId, "error", "投資仮説の入力値が長すぎます。");
  }

  const decision = await prisma.investmentDecision.findFirst({
    where: {
      id: investmentDecisionId,
      companyId,
      decision: {
        in: [DecisionType.BUY, DecisionType.MONITOR],
      },
    },
    select: {
      id: true,
      investmentThesis: {
        select: { id: true },
      },
    },
  });

  if (!decision) {
    redirectWithMessage(
      companyId,
      "error",
      "BUYまたはMONITORの判断を選択してください。",
    );
  }

  if (decision.investmentThesis) {
    redirectWithMessage(
      companyId,
      "error",
      "選択した判断には既に投資仮説があります。",
    );
  }

  await prisma.investmentThesis.create({
    data: {
      companyId,
      investmentDecisionId,
      ...fields,
    },
  });

  revalidatePath(`/companies/${companyId}`);
  redirectWithMessage(companyId, "success", "投資仮説を登録しました。");
}

export async function createObservationLog(
  companyId: string,
  formData: FormData,
) {
  const investmentThesisId = getText(formData, "investmentThesisId");
  const observedAtText = getText(formData, "observedAt");
  const currentPrice = parseOptionalDecimal(getText(formData, "currentPrice"));
  const summary = getText(formData, "summary");
  const optionalFields = {
    financialNotes: getText(formData, "financialNotes") || null,
    priceNotes: getText(formData, "priceNotes") || null,
    newsNotes: getText(formData, "newsNotes") || null,
    humanMemo: getText(formData, "humanMemo") || null,
  };

  if (!investmentThesisId || !observedAtText || !summary) {
    redirectWithMessage(
      companyId,
      "error",
      "投資仮説、観察日、サマリーを入力してください。",
    );
  }

  if (
    summary.length > 3000 ||
    Object.values(optionalFields).some(
      (value) => value !== null && value.length > 3000,
    )
  ) {
    redirectWithMessage(companyId, "error", "観察ログの入力値が長すぎます。");
  }

  if (currentPrice === undefined) {
    redirectWithMessage(companyId, "error", "現在株価が無効です。");
  }

  const observedAt = new Date(`${observedAtText}T00:00:00.000Z`);
  if (Number.isNaN(observedAt.getTime())) {
    redirectWithMessage(companyId, "error", "観察日が無効です。");
  }

  const thesis = await prisma.investmentThesis.findFirst({
    where: {
      id: investmentThesisId,
      companyId,
    },
    select: { id: true },
  });

  if (!thesis) {
    redirectWithMessage(companyId, "error", "投資仮説が見つかりません。");
  }

  await prisma.observationLog.create({
    data: {
      companyId,
      investmentThesisId,
      observedAt,
      currentPrice,
      summary,
      ...optionalFields,
    },
  });

  revalidatePath(`/companies/${companyId}`);
  redirectWithMessage(companyId, "success", "経過観察ログを登録しました。");
}

export async function recordCurrentCompanyScore(companyId: string) {
  let message: string;

  try {
    const result = await saveCurrentCompanyScore(companyId);
    message = result.message;
  } catch {
    redirectWithMessage(
      companyId,
      "error",
      "The current Company Card score could not be recorded.",
    );
  }

  revalidatePath(`/companies/${companyId}`);
  revalidatePath("/dashboard");
  redirectWithMessage(companyId, "success", message);
}

export async function recordCurrentGapStatus(companyId: string) {
  let message: string;

  try {
    const result = await saveCurrentGapStatus(companyId);
    message = result.message;
  } catch {
    redirectWithMessage(
      companyId,
      "error",
      "The current gap status could not be recorded.",
    );
  }

  revalidatePath(`/companies/${companyId}`);
  revalidatePath("/dashboard");
  redirectWithMessage(companyId, "success", message);
}

export async function generateResearchMemoDraft(companyId: string) {
  let message: string;

  try {
    await generateAIResearchMemo(companyId);
    message = "AI Research Memo Draftを生成して保存しました。";
  } catch (error) {
    if (
      error instanceof OpenAIConfigurationError ||
      error instanceof OpenAIModelUnavailableError ||
      error instanceof OpenAIAuthenticationError ||
      error instanceof OpenAIRequestError ||
      error instanceof ResearchMemoGenerationError
    ) {
      redirectWithMessage(companyId, "error", error.message);
    }

    redirectWithMessage(
      companyId,
      "error",
      "AI Research Memo Draftを生成できませんでした。",
    );
  }

  revalidatePath(`/companies/${companyId}`);
  redirectWithMessage(companyId, "success", message);
}

export async function createManualResearchMemo(
  companyId: string,
  formData: FormData,
) {
  const title = getText(formData, "title");
  const content = getText(formData, "content");

  if (!title || !content) {
    redirectWithMessage(
      companyId,
      "error",
      "Manual Research Memoのtitleとcontentを入力してください。",
    );
  }

  if (title.length > 160 || content.length > 30_000) {
    redirectWithMessage(
      companyId,
      "error",
      "Manual Research Memoの入力値が長すぎます。",
    );
  }

  try {
    await saveManualResearchMemo(companyId, title, content);
  } catch (error) {
    if (error instanceof ResearchMemoGenerationError) {
      redirectWithMessage(companyId, "error", error.message);
    }

    redirectWithMessage(
      companyId,
      "error",
      "Manual Research Memoを保存できませんでした。",
    );
  }

  revalidatePath(`/companies/${companyId}`);
  redirectWithMessage(
    companyId,
    "success",
    "Manual Research Memoを保存しました。",
  );
}
