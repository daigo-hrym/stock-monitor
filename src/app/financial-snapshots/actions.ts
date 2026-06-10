"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const decimalFields = [
  "revenue",
  "operatingProfit",
  "operatingMargin",
  "roa",
  "stockPrice",
  "sharesOutstanding",
  "eps",
  "per",
  "pbr",
  "operatingCashFlow",
  "investingCashFlow",
  "freeCashFlow",
  "financingCashFlow",
  "dividendPerShare",
  "payoutRatio",
  "debtRatio",
  "equityRatio",
  "accountsReceivable",
  "accountsReceivableSalesRatio",
  "inventory",
  "inventorySalesRatio",
  "buybackAmount",
  "buybackShares",
] as const;

function getText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function redirectWithMessage(type: "error" | "success", message: string): never {
  redirect(`/financial-snapshots?${type}=${encodeURIComponent(message)}`);
}

function parseNullableDecimal(value: string) {
  if (!value) {
    return null;
  }

  try {
    return new Prisma.Decimal(value);
  } catch {
    return undefined;
  }
}

export async function createFinancialSnapshot(formData: FormData) {
  const companyId = getText(formData, "companyId");
  const fiscalYearText = getText(formData, "fiscalYear");
  const fiscalPeriod = getText(formData, "fiscalPeriod").toUpperCase();
  const periodEndDateText = getText(formData, "periodEndDate");

  if (!companyId || !fiscalYearText || !fiscalPeriod || !periodEndDateText) {
    redirectWithMessage("error", "基本情報をすべて入力してください。");
  }

  const fiscalYear = Number(fiscalYearText);
  if (
    !Number.isInteger(fiscalYear) ||
    fiscalYear < 1900 ||
    fiscalYear > 2200 ||
    fiscalPeriod.length > 20
  ) {
    redirectWithMessage("error", "決算年度または決算期が無効です。");
  }

  const periodEndDate = new Date(`${periodEndDateText}T00:00:00.000Z`);
  if (Number.isNaN(periodEndDate.getTime())) {
    redirectWithMessage("error", "決算期末日が無効です。");
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });

  if (!company) {
    redirectWithMessage("error", "選択された会社が見つかりません。");
  }

  const decimalData: Record<
    (typeof decimalFields)[number],
    Prisma.Decimal | null
  > = {} as Record<(typeof decimalFields)[number], Prisma.Decimal | null>;

  for (const field of decimalFields) {
    const parsedValue = parseNullableDecimal(getText(formData, field));

    if (parsedValue === undefined) {
      redirectWithMessage("error", `${field}の数値が無効です。`);
    }

    decimalData[field] = parsedValue;
  }

  const existingSnapshot = await prisma.financialSnapshot.findUnique({
    where: {
      companyId_fiscalYear_fiscalPeriod: {
        companyId,
        fiscalYear,
        fiscalPeriod,
      },
    },
    select: { id: true },
  });

  if (existingSnapshot) {
    redirectWithMessage(
      "error",
      "同じ会社、決算年度、決算期のデータが既に登録されています。",
    );
  }

  await prisma.financialSnapshot.create({
    data: {
      companyId,
      fiscalYear,
      fiscalPeriod,
      periodEndDate,
      ...decimalData,
    },
  });

  revalidatePath("/financial-snapshots");
  redirectWithMessage("success", "Financial Snapshotを登録しました。");
}
