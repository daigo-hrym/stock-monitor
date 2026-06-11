import type { Metadata } from "next";
import { CompanyCard } from "@/components/company-card";
import { PageHeader } from "@/components/page-header";
import { getCompanyCardGalleryItems } from "@/lib/company-card-data";

export const metadata: Metadata = {
  title: "Cards",
};

export const dynamic = "force-dynamic";

export default async function CardsPage() {
  const items = await getCompanyCardGalleryItems();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Card Gallery"
        description="登録済みの全Companyを、分析管理の進捗と財務上の特徴をまとめた企業カードとして一覧表示します。"
      />

      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-600">
        Level、Financial Stats、Badgeは投資助言や企業価値の評価ではなく、登録データと分析管理状況の可視化です。最終判断は人間が行います。
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Companies</h2>
          <p className="mt-1 text-sm text-slate-500">
            属性・Badgeフィルターは後続フェーズで追加予定です。
          </p>
        </div>
        <span className="text-sm text-slate-500">{items.length}件</span>
      </div>

      {items.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
          Companyがまだ登録されていません。
        </section>
      ) : (
        <section className="grid items-start gap-6 xl:grid-cols-2">
          {items.map((item) => (
            <CompanyCard
              key={item.companyId}
              card={item.card}
              variant="gallery"
              href={`/companies/${item.companyId}`}
              snapshotCount={item.snapshotCount}
            />
          ))}
        </section>
      )}
    </div>
  );
}
