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

export async function createCompany(formData: FormData) {
  const ticker = getRequiredText(formData, "ticker").toUpperCase();
  const name = getRequiredText(formData, "name");
  const exchange = getRequiredText(formData, "exchange").toUpperCase();
  const industry = getRequiredText(formData, "industry");
  const currency = getRequiredText(formData, "currency").toUpperCase();

  if (!ticker || !name || !exchange || !industry || !currency) {
    redirectWithMessage("error", "すべての項目を入力してください。");
  }

  if (
    ticker.length > 20 ||
    name.length > 120 ||
    exchange.length > 40 ||
    industry.length > 80 ||
    currency.length > 3
  ) {
    redirectWithMessage("error", "入力値が長すぎます。");
  }

  const existingCompany = await prisma.company.findUnique({
    where: {
      ticker_exchange: {
        ticker,
        exchange,
      },
    },
    select: { id: true },
  });

  if (existingCompany) {
    redirectWithMessage(
      "error",
      "同じ証券コードと市場の会社が既に登録されています。",
    );
  }

  await prisma.company.create({
    data: {
      ticker,
      name,
      exchange,
      industry,
      currency,
    },
  });

  revalidatePath("/companies");
  redirectWithMessage("success", "会社を登録しました。");
}
