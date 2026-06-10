import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Notifications",
};

export default function NotificationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Notifications"
        description="投資仮説と現在状況のギャップや、確認が必要な変化を表示します。"
      />
      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
        新しい通知はありません。
      </section>
    </div>
  );
}
