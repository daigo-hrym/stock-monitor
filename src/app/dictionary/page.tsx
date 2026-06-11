import type { Metadata } from "next";
import { DictionaryBrowser } from "@/components/dictionary-browser";
import { PageHeader } from "@/components/page-header";
import {
  badgeDictionary,
  scoreDictionary,
} from "@/domain/company-card-dictionary";

export const metadata: Metadata = {
  title: "Badge / Score Dictionary",
};

type DictionaryPageProps = {
  searchParams: Promise<{
    section?: string;
  }>;
};

export default async function DictionaryPage({
  searchParams,
}: DictionaryPageProps) {
  const { section } = await searchParams;
  const initialSection = section === "badges" ? "badges" : "scores";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Badge / Score Dictionary"
        description="Company CardのFinancial StatsとBadgesが何を見ているかを確認する学習用ページです。"
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-950">How to use Dictionary</h2>
        <div className="mt-3 grid gap-4 text-sm leading-6 text-slate-600 md:grid-cols-3">
          <p>
            <strong className="text-slate-900">Company detail:</strong>{" "}
            そのCompanyのスコア算出要因とBadge付与理由を確認します。
          </p>
          <p>
            <strong className="text-slate-900">Gallery:</strong>{" "}
            ScoreやBadgeの意味を理解してCompany Cardを探索します。
          </p>
          <p>
            <strong className="text-slate-900">Comparison:</strong>{" "}
            Company間のスコア差と、次に確認すべき指標を読み解きます。
          </p>
        </div>
      </section>

      <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 px-5 py-4 text-sm leading-6 text-cyan-950">
        Score and badges are for analysis learning and visualization, not
        investment advice. 最終投資判断は人間が行います。
      </div>

      <DictionaryBrowser
        scores={scoreDictionary}
        badges={badgeDictionary}
        initialSection={initialSection}
      />
    </div>
  );
}
