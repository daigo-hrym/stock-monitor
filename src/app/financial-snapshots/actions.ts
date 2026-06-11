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

function redirectEditWithError(snapshotId: string, message: string): never {
  redirect(
    `/financial-snapshots/${snapshotId}/edit?error=${encodeURIComponent(message)}`,
  );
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

function parseSnapshotValues(formData: FormData):
  | {
      ok: true;
      data: {
        fiscalYear: number;
        fiscalPeriod: string;
        periodEndDate: Date;
      } & Record<
        (typeof financialSnapshotDecimalFields)[number],
        Prisma.Decimal | null
      >;
    }
  | { ok: false; error: string } {
  const fiscalYearText = getText(formData, "fiscalYear");
  const fiscalPeriod = getText(formData, "fiscalPeriod").toUpperCase();
  const periodEndDateText = getText(formData, "periodEndDate");

  if (!fiscalYearText || !fiscalPeriod || !periodEndDateText) {
    return {
      ok: false,
      error: "fiscalYear、fiscalPeriod、periodEndDateは必須です。",
    };
  }

  const fiscalYear = Number(fiscalYearText);

  if (
    !Number.isInteger(fiscalYear) ||
    fiscalYear < 1900 ||
    fiscalYear > 2200 ||
    fiscalPeriod.length > 20
  ) {
    return { ok: false, error: "決算年度または決算期が無効です。" };
  }

  const periodEndDate = parseDateInput(periodEndDateText);

  if (!periodEndDate) {
    return { ok: false, error: "決算期末日が無効です。" };
  }

  const decimalData = {} as Record<
    (typeof financialSnapshotDecimalFields)[number],
    Prisma.Decimal | null
  >;

  for (const field of financialSnapshotDecimalFields) {
    const parsedValue = parseNullableDecimal(getText(formData, field));

    if (parsedValue === undefined) {
      return { ok: false, error: `${field}の数値が無効です。` };
    }

    decimalData[field] = parsedValue;
  }

  return {
    ok: true,
    data: {
      fiscalYear,
      fiscalPeriod,
      periodEndDate,
      ...decimalData,
    },
  };
}

export async function createFinancialSnapshot(formData: FormData) {
  const companyId = getText(formData, "companyId");

  if (!companyId) {
    redirectWithMessage("error", "Companyを選択してください。");
  }

  const parsed = parseSnapshotValues(formData);

  if (!parsed.ok) {
    redirectWithMessage("error", parsed.error);
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true },
  });

  if (!company) {
    redirectWithMessage("error", "選択された会社が見つかりません。");
  }

  const existingSnapshot = await prisma.financialSnapshot.findUnique({
    where: {
      companyId_fiscalYear_fiscalPeriod: {
        companyId,
        fiscalYear: parsed.data.fiscalYear,
        fiscalPeriod: parsed.data.fiscalPeriod,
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
      ...parsed.data,
    },
  });

  revalidateSnapshotPages(companyId);
  redirectWithMessage("success", "Financial Snapshotを登録しました。");
}

export async function updateFinancialSnapshot(
  snapshotId: string,
  formData: FormData,
) {
  const snapshot = await prisma.financialSnapshot.findUnique({
    where: { id: snapshotId },
    select: {
      id: true,
      companyId: true,
    },
  });

  if (!snapshot) {
    redirectWithMessage("error", "編集対象のSnapshotが見つかりません。");
  }

  const parsed = parseSnapshotValues(formData);

  if (!parsed.ok) {
    redirectEditWithError(snapshotId, parsed.error);
  }

  const duplicate = await prisma.financialSnapshot.findFirst({
    where: {
      companyId: snapshot.companyId,
      fiscalYear: parsed.data.fiscalYear,
      fiscalPeriod: parsed.data.fiscalPeriod,
      id: { not: snapshot.id },
    },
    select: { id: true },
  });

  if (duplicate) {
    redirectEditWithError(
      snapshotId,
      "同じ会社、決算年度、決算期のデータが既に登録されています。",
    );
  }

  await prisma.financialSnapshot.update({
    where: { id: snapshot.id },
    data: parsed.data,
  });

  revalidateSnapshotPages(snapshot.companyId);
  redirectWithMessage("success", "Financial Snapshotを更新しました。");
}

export async function deleteFinancialSnapshot(snapshotId: string) {
  const snapshot = await prisma.financialSnapshot.findUnique({
    where: { id: snapshotId },
    select: {
      id: true,
      companyId: true,
    },
  });

  if (!snapshot) {
    redirectWithMessage("error", "削除対象のSnapshotが見つかりません。");
  }

  await prisma.financialSnapshot.delete({
    where: { id: snapshot.id },
  });

  revalidateSnapshotPages(snapshot.companyId);
  redirectWithMessage("success", "Financial Snapshotを削除しました。");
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
  for (const companyId of new Set(
    validation.data.map((snapshot) => snapshot.companyId),
  )) {
    revalidatePath(`/companies/${companyId}`);
  }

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

function parseDateInput(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function revalidateSnapshotPages(companyId: string) {
  revalidatePath("/financial-snapshots");
  revalidatePath(`/companies/${companyId}`);
  revalidatePath("/dashboard");
  revalidatePath("/watchlist");
  revalidatePath("/cards");
  revalidatePath("/notifications");
}
