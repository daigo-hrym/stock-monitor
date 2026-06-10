import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Watchlist",
};

export default function WatchlistPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Watchlist"
        description="Monitorと判断した銘柄について、確認すべき条件と変化を追跡します。"
      />
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
        Watchlistは空です。
      </section>
    </div>
  );
}
