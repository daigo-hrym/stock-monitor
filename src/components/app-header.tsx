"use client";

import { usePathname } from "next/navigation";
import {
  NotificationBell,
  type NotificationCounts,
} from "@/components/notification-bell";

const pageDefinitions = [
  {
    match: (pathname: string) => pathname === "/" || pathname === "/dashboard",
    title: "Dashboard",
    subtitle:
      "Daily Reviewが生成する通知や履歴は確認観点。最終判断はユーザーが行う",
  },
  {
    match: (pathname: string) => pathname.startsWith("/companies"),
    title: "Companies",
    subtitle: "企業情報と分析記録",
  },
  {
    match: (pathname: string) => pathname.startsWith("/watchlist"),
    title: "Watchlist",
    subtitle:
      "Mock分析は確認観点を提示するだけ。投資判断の変更は人間が行う",
  },
  {
    match: (pathname: string) => pathname.startsWith("/notifications"),
    title: "Notifications",
    subtitle: "確認が必要なシグナル",
  },
  {
    match: (pathname: string) => pathname.startsWith("/cards"),
    title: "Gallery",
    subtitle:
      "Level、Financial Stats、Badgeは登録データと分析管理状況の可視化。最終判断は人間が行う",
  },
  {
    match: (pathname: string) => pathname.startsWith("/comparison"),
    title: "Comparison",
    subtitle:
      "比較は確認補助。業種差や会計条件を確認し、最終判断は人間が行う",
  },
  {
    match: (pathname: string) => pathname.startsWith("/dictionary"),
    title: "Measures",
    subtitle: "ScoreとBadgeの定義",
  },
  {
    match: (pathname: string) => pathname.startsWith("/research-themes"),
    title: "Research Themes",
    subtitle: "調査テーマと検索条件",
  },
  {
    match: (pathname: string) => pathname.startsWith("/financial-snapshots"),
    title: "Financial Snapshots",
    subtitle: "財務データの登録と管理",
  },
] as const;

export function AppHeader({ counts }: { counts: NotificationCounts }) {
  const pathname = usePathname();
  const currentPage = pageDefinitions.find((page) => page.match(pathname)) ?? {
    title: "Stock Gallery",
    subtitle: "投資仮説と企業分析",
  };

  return (
    <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-3 backdrop-blur lg:px-10">
      <div className="min-w-0">
        <p className="truncate text-base font-semibold text-slate-950">
          {currentPage.title}
        </p>
        <p className="truncate text-xs text-slate-500">
          {currentPage.subtitle}
        </p>
      </div>
      <NotificationBell counts={counts} />
    </header>
  );
}
