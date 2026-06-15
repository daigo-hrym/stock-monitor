import type { Metadata } from "next";
import { CardGallery } from "@/components/card-gallery";
import { EmptyState } from "@/components/empty-state";
import { getCompanyCardGalleryItems } from "@/lib/company-card-data";

export const metadata: Metadata = {
  title: "Cards",
};

export const dynamic = "force-dynamic";

export default async function CardsPage() {
  const items = await getCompanyCardGalleryItems();

  return (
    <div>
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
