"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

function getRequiredText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function redirectWithMessage(type: "error" | "success", message: string): never {
  redirect(`/companies?${type}=${encodeURIComponent(message)}`);
}

function redirectCreateWithError(message: string): never {
  redirect(
    `/companies?add=company&error=${encodeURIComponent(message)}`,
  );
}

function redirectEditWithError(companyId: string, message: string): never {
  redirect(`/companies/${companyId}/edit?error=${encodeURIComponent(message)}`);
}

function parseCompanyInput(formData: FormData) {
  const ticker = getRequiredText(formData, "ticker").toUpperCase();
  const name = getRequiredText(formData, "name");
  const exchange = getRequiredText(formData, "exchange").toUpperCase();
  const industry = getRequiredText(formData, "industry");
  const currency = getRequiredText(formData, "currency").toUpperCase();

  if (!ticker || !name || !exchange || !industry || !currency) {
    return { ok: false, error: "すべての項目を入力してください。" } as const;
  }

  if (
    ticker.length > 20 ||
    name.length > 120 ||
    exchange.length > 40 ||
    industry.length > 80 ||
    currency.length > 3
  ) {
    return { ok: false, error: "入力値が長すぎます。" } as const;
  }

  return {
    ok: true,
    data: { ticker, name, exchange, industry, currency },
  } as const;
}

export async function createCompany(formData: FormData) {
  const parsed = parseCompanyInput(formData);

  if (!parsed.ok) {
    redirectCreateWithError(parsed.error);
  }

  const existingCompany = await prisma.company.findUnique({
    where: {
      ticker_exchange: {
        ticker: parsed.data.ticker,
        exchange: parsed.data.exchange,
      },
    },
    select: { id: true },
  });

  if (existingCompany) {
    redirectCreateWithError(
      "同じ証券コードと市場の会社が既に登録されています。",
    );
  }

  await prisma.company.create({
    data: parsed.data,
  });

  revalidateCompanyPages();
  redirectWithMessage("success", "会社を登録しました。");
}

export async function updateCompany(companyId: string, formData: FormData) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });

  if (!company) {
    redirectWithMessage("error", "編集対象のCompanyが見つかりません。");
  }

  const parsed = parseCompanyInput(formData);

  if (!parsed.ok) {
    redirectEditWithError(companyId, parsed.error);
  }

  const duplicate = await prisma.company.findFirst({
    where: {
      ticker: parsed.data.ticker,
      exchange: parsed.data.exchange,
      id: { not: companyId },
    },
    select: { id: true },
  });

  if (duplicate) {
    redirectEditWithError(
      companyId,
      "同じ証券コードと市場の会社が既に登録されています。",
    );
  }

  await prisma.company.update({
    where: { id: companyId },
    data: parsed.data,
  });

  revalidateCompanyPages(companyId);
  redirectWithMessage("success", "Companyを更新しました。");
}

export async function deleteCompany(companyId: string) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      _count: {
        select: {
          financialSnapshots: true,
          investmentDecisions: true,
          investmentTheses: true,
          observationLogs: true,
          researchMemos: true,
        },
      },
    },
  });

  if (!company) {
    redirectWithMessage("error", "削除対象のCompanyが見つかりません。");
  }

  const relatedCount =
    company._count.financialSnapshots +
    company._count.investmentDecisions +
    company._count.investmentTheses +
    company._count.observationLogs +
    company._count.researchMemos;

  if (relatedCount > 0) {
    redirectWithMessage(
      "error",
      "関連データがあるため削除できません。先にFinancial Snapshot、Investment Decision、Investment Thesis、Observation Log、Research Memoを削除してください。",
    );
  }

  await prisma.company.delete({
    where: { id: companyId },
  });

  revalidateCompanyPages();
  redirectWithMessage("success", "Companyを削除しました。");
}

function revalidateCompanyPages(companyId?: string) {
  revalidatePath("/companies");
  revalidatePath("/financial-snapshots");
  revalidatePath("/dashboard");
  revalidatePath("/watchlist");
  revalidatePath("/notifications");
  revalidatePath("/cards");

  if (companyId) {
    revalidatePath(`/companies/${companyId}`);
  }
}
