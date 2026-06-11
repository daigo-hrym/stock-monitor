import type { Metadata } from "next";
import { CompanyComparison } from "@/components/company-comparison";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { getCompanyComparisonData } from "@/lib/company-comparison-data";

export const metadata: Metadata = {
  title: "Company Comparison",
};

export const dynamic = "force-dynamic";

export default async function ComparisonPage() {
  const companies = await getCompanyComparisonData();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Company Comparison"
        description="複数Companyの最新財務、直近変化、Company Card statsを横並びで比較します。"
      />

      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-600">
        ハイライトとSummaryは比較補助であり、投資助言や推奨順位ではありません。業種差や会計条件を確認し、最終判断は人間が行います。
      </div>

      {companies.length < 2 ? (
        <EmptyState
          title="比較できるCompanyが不足しています"
          reason="Company Comparisonには2社以上のCompany登録が必要です。Financial SnapshotがないCompanyも選択できます。"
          actionLabel="Add companies"
          actionHref="/companies?add=company"
        />
      ) : (
        <CompanyComparison companies={companies} />
      )}
    </div>
  );
}
