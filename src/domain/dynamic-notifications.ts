import type { WatchlistItem } from "@/lib/watchlist-data";

export type NotificationSeverity = "high" | "medium" | "low" | "info";
export type NotificationSource =
  | "dynamic_gap"
  | "missing_setup"
  | "stale_observation"
  | "manual";

export type DynamicNotification = {
  id: string;
  type: string;
  severity: NotificationSeverity;
  source: NotificationSource;
  title: string;
  message: string;
  investmentThesisId: string | null;
  company: {
    id: string;
    ticker: string;
    name: string;
  };
  relatedStatus: string | null;
};

const severityOrder: Record<NotificationSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
  info: 3,
};

const staleObservationDays = 30;

export function generateDynamicNotifications(
  items: WatchlistItem[],
  now = new Date(),
): DynamicNotification[] {
  return items
    .flatMap((item) => generateCompanyNotifications(item, now))
    .sort(
      (left, right) =>
        severityOrder[left.severity] - severityOrder[right.severity] ||
        left.company.name.localeCompare(right.company.name, "ja"),
    );
}

function generateCompanyNotifications(
  item: WatchlistItem,
  now: Date,
): DynamicNotification[] {
  const notifications: DynamicNotification[] = [];
  const company = {
    id: item.company.id,
    ticker: item.company.ticker,
    name: item.company.name,
  };
  const investmentThesisId = item.latestThesis?.id ?? null;

  if (item.gapStatus === "warning") {
    const reasons = item.gapAnalysisResults
      .filter((result) => result.status === "warning")
      .slice(0, 2)
      .map((result) => `${result.title}: ${result.reason}`);

    notifications.push({
      id: `${company.id}:gap-warning`,
      type: "gap_warning",
      severity: "high",
      source: "dynamic_gap",
      title: "Gap Analysisにwarningがあります",
      message:
        reasons.join(" ") ||
        "投資仮説と現在状況のギャップについて、人間による確認が必要です。",
      investmentThesisId,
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
      type: "gap_watch",
      severity: "medium",
      source: "dynamic_gap",
      title: "Gap Analysisにwatch項目があります",
      message:
        reasons.join(" ") ||
        "投資仮説と現在状況の変化を継続的に確認してください。",
      investmentThesisId,
      company,
      relatedStatus: "watch",
    });
  }

  if (!item.latestThesis) {
    notifications.push({
      id: `${company.id}:thesis-not-set`,
      type: "thesis_not_set",
      severity: "info",
      source: "missing_setup",
      title: "Investment Thesisが未登録です",
      message:
        "最新のBUY / MONITOR判断に対する期待シナリオ、リスク、撤退条件を登録してください。",
      investmentThesisId: null,
      company,
      relatedStatus: "thesis_not_set",
    });
  } else if (!item.latestObservation) {
    notifications.push({
      id: `${company.id}:observation-not-set`,
      type: "observation_not_set",
      severity: "info",
      source: "missing_setup",
      title: "Observation Logが未登録です",
      message:
        "最新の投資仮説に対する現在状況と、人間による確認メモを登録してください。",
      investmentThesisId,
      company,
      relatedStatus: "observation_not_set",
    });
  } else {
    const daysSinceObservation = differenceInDays(
      item.latestObservation.observedAt,
      now,
    );

    if (daysSinceObservation >= staleObservationDays) {
      notifications.push({
        id: `${company.id}:observation-stale`,
        type: "observation_stale",
        severity: "medium",
        source: "stale_observation",
        title: "Observation Logの更新が必要です",
        message: `最新Observationから${daysSinceObservation}日経過しています。現在状況と投資仮説のギャップを再確認してください。`,
        investmentThesisId,
        company,
        relatedStatus: "stale",
      });
    }
  }

  if (item.company.financialSnapshots.length === 0) {
    notifications.push({
      id: `${company.id}:financial-data-missing`,
      type: "financial_data_missing",
      severity: "low",
      source: "missing_setup",
      title: "Financial Snapshotがありません",
      message:
        "財務推移とGap Analysisを確認するため、Financial Snapshotを登録してください。",
      investmentThesisId,
      company,
      relatedStatus: "financial_data_missing",
    });
  } else if (item.company.financialSnapshots.length < 2) {
    notifications.push({
      id: `${company.id}:financial-data-insufficient`,
      type: "financial_data_insufficient",
      severity: "low",
      source: "missing_setup",
      title: "Financial Snapshotが不足しています",
      message:
        "財務推移を比較するには2期以上のFinancial Snapshotが必要です。",
      investmentThesisId,
      company,
      relatedStatus: "financial_data_insufficient",
    });
  }

  return notifications;
}

function differenceInDays(from: Date, to: Date) {
  return Math.max(
    0,
    Math.floor((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000)),
  );
}
