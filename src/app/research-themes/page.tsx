import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Research Themes",
};

export default function ResearchThemesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Research Themes"
        description="業界、技術、社会変化など、銘柄調査の起点となるテーマを管理します。"
      />
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
        調査テーマはまだありません。
      </section>
    </div>
  );
}
