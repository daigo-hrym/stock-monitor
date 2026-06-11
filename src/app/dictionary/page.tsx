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

export default function DictionaryPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Badge / Score Dictionary"
        description="Company CardのFinancial StatsとBadgesが何を見ているかを確認する学習用ページです。"
      />

      <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 px-5 py-4 text-sm leading-6 text-cyan-950">
        Score and badges are for analysis learning and visualization, not
        investment advice. 最終投資判断は人間が行います。
      </div>

      <DictionaryBrowser scores={scoreDictionary} badges={badgeDictionary} />
    </div>
  );
}
