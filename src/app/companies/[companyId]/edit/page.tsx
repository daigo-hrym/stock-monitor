import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCompany } from "@/app/companies/actions";
import { FormMessage } from "@/components/form-message";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Edit Company",
};

type EditCompanyPageProps = {
  params: Promise<{
    companyId: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

export default async function EditCompanyPage({
  params,
  searchParams,
}: EditCompanyPageProps) {
  const { companyId } = await params;
  const [company, message] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
    }),
    searchParams,
  ]);

  if (!company) {
    notFound();
  }

  const updateAction = updateCompany.bind(null, company.id);

  return (
    <div className="space-y-8">
      <Link
        href={`/companies/${company.id}`}
        className="inline-flex text-sm font-medium text-cyan-700 hover:underline"
      >
        ← Company詳細へ戻る
      </Link>

      <header>
        <p className="text-xs font-semibold tracking-[0.18em] text-cyan-700 uppercase">
          {company.ticker} · {company.exchange}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          会社情報を編集
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Company IDと関連データを維持したまま基本情報を更新
        </p>
      </header>

      <FormMessage error={message.error} />

      <form
        action={updateAction}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
      >
        <CompanyField
          label="証券コード"
          name="ticker"
          defaultValue={company.ticker}
          maxLength={20}
        />
        <CompanyField
          label="会社名"
          name="name"
          defaultValue={company.name}
          maxLength={120}
        />
        <CompanyField
          label="市場"
          name="exchange"
          defaultValue={company.exchange}
          maxLength={40}
        />
        <CompanyField
          label="業種"
          name="industry"
          defaultValue={company.industry}
          maxLength={80}
        />
        <CompanyField
          label="通貨"
          name="currency"
          defaultValue={company.currency}
          maxLength={3}
        />
        <div className="flex flex-wrap items-center gap-3 pt-2 md:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            変更を保存
          </button>
          <Link
            href={`/companies/${company.id}`}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </Link>
        </div>
      </form>
    </div>
  );
}

function CompanyField({
  label,
  name,
  defaultValue,
  maxLength,
}: {
  label: string;
  name: string;
  defaultValue: string;
  maxLength: number;
}) {
  return (
    <label className="text-sm font-medium text-slate-700">
      {label} *
      <input
        className={inputClassName}
        name={name}
        defaultValue={defaultValue}
        maxLength={maxLength}
        required
      />
    </label>
  );
}
