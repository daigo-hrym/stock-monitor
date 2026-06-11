import type { WatchlistItem } from "@/lib/watchlist-data";

export type NotificationSeverity = "high" | "medium" | "low" | "info";

export type DynamicNotification = {
  id: string;
  severity: NotificationSeverity;
  title: string;
  message: string;
  company: {
    id: string;
    ticker: string;
    name: string;
  };
  relatedStatus: string;
};

const severityOrder: Record<NotificationSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
  info: 3,
};

export function generateDynamicNotifications(
  items: WatchlistItem[],
): DynamicNotification[] {
  return items
    .flatMap((item) => generateCompanyNotifications(item))
    .sort(
      (left, right) =>
        severityOrder[left.severity] - severityOrder[right.severity] ||
        left.company.name.localeCompare(right.company.name, "ja"),
    );
}

function generateCompanyNotifications(
  item: WatchlistItem,
): DynamicNotification[] {
  const notifications: DynamicNotification[] = [];
  const company = {
    id: item.company.id,
    ticker: item.company.ticker,
    name: item.company.name,
  };

  if (item.gapStatus === "warning") {
    const reasons = item.gapAnalysisResults
      .filter((result) => result.status === "warning")
      .slice(0, 2)
      .map((result) => `${result.title}: ${result.reason}`);

    notifications.push({
      id: `${company.id}:gap-warning`,
      severity: "high",
      title: "Gap Analysisで警告があります",
      message:
        reasons.join(" ") ||
        "仮説と現在状況のギャップについて人間による確認が必要です。",
      company,
      relatedStatus: "warning",
    });
  } else if (item.gapStatus === "watch") {
    const reasons = item.gapAnalysisResults
      .filter((result) => result.status === "watch")
      .slice(0, 2)
      .map((result) => `${result.title}: ${result.reason}`);

    notifications.push({
      id: `${company.id}:gap-watch`,
      severity: "medium",
      title: "Gap Analysisに確認項目があります",
      message:
        reasons.join(" ") ||
        "仮説と現在状況の変化を継続的に確認してください。",
      company,
      relatedStatus: "watch",
    });
  }

  if (!item.latestThesis) {
    notifications.push({
      id: `${company.id}:thesis-not-set`,
      severity: "info",
      title: "Investment Thesisが未登録です",
      message:
        "最新のBUY / MONITOR判断に対する期待シナリオ、リスク、撤退条件を登録してください。",
      company,
      relatedStatus: "thesis_not_set",
    });
  } else if (!item.latestObservation) {
    notifications.push({
      id: `${company.id}:observation-not-set`,
      severity: "info",
      title: "Observation Logが未登録です",
      message:
        "最新の投資仮説に対する現在状況と、人間による確認メモを登録してください。",
      company,
      relatedStatus: "observation_not_set",
    });
  }

  if (item.company.financialSnapshots.length === 0) {
    notifications.push({
      id: `${company.id}:financial-data-missing`,
      severity: "low",
      title: "Financial Snapshotがありません",
      message:
        "財務推移とGap Analysisを確認するため、Financial Snapshotを登録してください。",
      company,
      relatedStatus: "financial_data_missing",
    });
  } else if (item.company.financialSnapshots.length < 2) {
    notifications.push({
      id: `${company.id}:financial-data-insufficient`,
      severity: "low",
      title: "Financial Snapshotが不足しています",
      message:
        "財務推移を比較するには2期以上のFinancial Snapshotが必要です。",
      company,
      relatedStatus: "financial_data_insufficient",
    });
  }

  return notifications;
}
