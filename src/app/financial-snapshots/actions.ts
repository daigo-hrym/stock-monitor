"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import type { CsvImportState } from "@/domain/financial-snapshot-csv";
import {
  buildSnapshotKey,
  validateFinancialSnapshotCsv,
} from "@/lib/financial-snapshot-csv";
import { financialSnapshotDecimalFields } from "@/lib/financial-snapshot";
import { prisma } from "@/lib/prisma";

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
    (typeof financialSnapshotDecimalFields)[number],
    Prisma.Decimal | null
  > = {} as Record<
    (typeof financialSnapshotDecimalFields)[number],
    Prisma.Decimal | null
  >;

  for (const field of financialSnapshotDecimalFields) {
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

export async function importFinancialSnapshotsCsv(
  _previousState: CsvImportState,
  formData: FormData,
): Promise<CsvImportState> {
  const file = formData.get("csvFile");

  if (!(file instanceof File) || file.size === 0) {
    return errorState(null, "CSVファイルを選択してください。");
  }

  if (file.size > 2 * 1024 * 1024) {
    return errorState(null, "CSVファイルは2MB以下にしてください。");
  }

  if (!file.name.toLowerCase().endsWith(".csv")) {
    return errorState(null, "拡張子が.csvのファイルを選択してください。");
  }

  let csvText: string;

  try {
    csvText = await file.text();
  } catch {
    return errorState(null, "CSVファイルを読み込めませんでした。");
  }

  const [companies, existingSnapshots] = await Promise.all([
    prisma.company.findMany({
      select: {
        id: true,
        ticker: true,
      },
    }),
    prisma.financialSnapshot.findMany({
      select: {
        companyId: true,
        fiscalYear: true,
        fiscalPeriod: true,
      },
    }),
  ]);
  const existingKeys = new Set(
    existingSnapshots.map((snapshot) =>
      buildSnapshotKey(
        snapshot.companyId,
        snapshot.fiscalYear,
        snapshot.fiscalPeriod,
      ),
    ),
  );
  const validation = validateFinancialSnapshotCsv({
    csvText,
    companies,
    existingKeys,
  });

  if (validation.errors.length > 0) {
    return {
      status: "error",
      successCount: 0,
      errors: validation.errors,
    };
  }

  try {
    await prisma.$transaction(
      validation.data.map((data) =>
        prisma.financialSnapshot.create({ data }),
      ),
    );
  } catch {
    return errorState(
      null,
      "登録処理に失敗しました。DBは変更されていません。再度内容を確認してください。",
    );
  }

  revalidatePath("/financial-snapshots");
  revalidatePath("/dashboard");
  revalidatePath("/watchlist");
  revalidatePath("/cards");

  return {
    status: "success",
    successCount: validation.data.length,
    errors: [],
  };
}

function errorState(
  lineNumber: number | null,
  message: string,
): CsvImportState {
  return {
    status: "error",
    successCount: 0,
    errors: [{ lineNumber, message }],
  };
}
