import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Dashboard",
};

const summaries = [
  { label: "Research Themes", value: "0", note: "調査中のテーマ" },
  { label: "Companies", value: "0", note: "登録済み銘柄" },
  { label: "Watchlist", value: "0", note: "経過観察中" },
  { label: "Notifications", value: "0", note: "未確認の変化" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="調査テーマ、銘柄、投資仮説の現在地を一覧で確認します。"
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map((summary) => (
          <article
            key={summary.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-600">{summary.label}</p>
            <p className="mt-3 text-3xl font-semibold text-slate-950">
              {summary.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{summary.note}</p>
          </article>
        ))}
      </section>

      <section className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-8">
        <h2 className="font-semibold text-slate-900">Recent activity</h2>
        <p className="mt-2 text-sm text-slate-600">
          まだ記録はありません。今後、仮説更新やギャップ検知の履歴を表示します。
        </p>
      </section>
    </div>
  );
}
