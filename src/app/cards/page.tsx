import type { Metadata } from "next";
import { CardGallery } from "@/components/card-gallery";
import { EmptyState } from "@/components/empty-state";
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

      {items.length === 0 ? (
        <EmptyState
          title="Card Galleryは空です"
          reason="企業カードは登録済みCompanyから動的に生成されます。Companyを追加するとLv.1カードから図鑑を構築できます。"
          actionLabel="Add companies to build your card gallery"
          actionHref="/companies?add=company"
        />
      ) : (
        <CardGallery items={items} />
      )}
    </div>
  );
}
