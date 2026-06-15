import type { Metadata } from "next";
import { CompanyComparison } from "@/components/company-comparison";
import { EmptyState } from "@/components/empty-state";
import { getCompanyComparisonData } from "@/lib/company-comparison-data";

export const metadata: Metadata = {
  title: "Company Comparison",
};

export const dynamic = "force-dynamic";

export default async function ComparisonPage() {
  const companies = await getCompanyComparisonData();

  return (
    <div className="space-y-8">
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
