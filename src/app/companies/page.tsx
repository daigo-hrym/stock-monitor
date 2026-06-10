import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Companies",
};

export default function CompaniesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Companies"
        description="調査対象の企業情報、財務スナップショット、投資判断を整理します。"
      />
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
        登録されている企業はありません。
      </section>
    </div>
  );
}
