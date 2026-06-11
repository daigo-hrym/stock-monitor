import type { DecisionType } from "@/generated/prisma/enums";
import type { ThesisGapAnalysisStatus } from "@/domain/thesis-gap-analysis";

export type NextActionKind =
  | "add_financial_snapshots"
  | "register_decision"
  | "register_thesis"
  | "add_observation"
  | "update_observation"
  | "review_gap_warning"
  | "monitor_gap_signals"
  | "continue_monitoring";

export type NextAction = {
  kind: NextActionKind;
  label: string;
  href: string;
  priority: "high" | "medium" | "normal";
};

export type ObservationStaleness = {
  observedAt: Date | null;
  daysSinceObservation: number | null;
  isStale: boolean;
  label: string;
};

type NextActionInput = {
  companyId: string;
  snapshotCount: number;
  latestDecision: {
    decision: DecisionType;
  } | null;
  hasThesis: boolean;
  latestObservationAt: Date | null;
  gapStatus: ThesisGapAnalysisStatus;
  now?: Date;
};

const staleAfterDays = 30;

export function buildCompanyNextAction(
  input: NextActionInput,
): {
  nextAction: NextAction;
  staleness: ObservationStaleness;
} {
  const staleness = getObservationStaleness(
    input.latestObservationAt,
    input.now,
  );
  const companyPath = `/companies/${input.companyId}`;

  if (input.gapStatus === "warning") {
    return {
      nextAction: action(
        "review_gap_warning",
        "Review gap warning",
        `${companyPath}#gap-analysis`,
        "high",
      ),
      staleness,
    };
  }

  if (input.snapshotCount < 2) {
    return {
      nextAction: action(
        "add_financial_snapshots",
        "Add at least two financial snapshots",
        `/financial-snapshots?companyId=${input.companyId}`,
        "high",
      ),
      staleness,
    };
  }

  if (!input.latestDecision) {
    return {
      nextAction: action(
        "register_decision",
        "Register investment decision",
        `${companyPath}#decision`,
        "high",
      ),
      staleness,
    };
  }

  if (
    (input.latestDecision.decision === "BUY" ||
      input.latestDecision.decision === "MONITOR") &&
    !input.hasThesis
  ) {
    return {
      nextAction: action(
        "register_thesis",
        "Register investment thesis",
        `${companyPath}#thesis`,
        "high",
      ),
      staleness,
    };
  }

  if (input.hasThesis && !input.latestObservationAt) {
    return {
      nextAction: action(
        "add_observation",
        "Add first observation log",
        `${companyPath}#observation`,
        "medium",
      ),
      staleness,
    };
  }

  if (staleness.isStale) {
    return {
      nextAction: action(
        "update_observation",
        "Update observation log",
        `${companyPath}#observation`,
        "medium",
      ),
      staleness,
    };
  }

  if (input.gapStatus === "watch") {
    return {
      nextAction: action(
        "monitor_gap_signals",
        "Monitor gap signals",
        `${companyPath}#gap-analysis`,
        "medium",
      ),
      staleness,
    };
  }

  return {
    nextAction: action(
      "continue_monitoring",
      "Continue monitoring",
      companyPath,
      "normal",
    ),
    staleness,
  };
}

export function getObservationStaleness(
  observedAt: Date | null,
  now = new Date(),
): ObservationStaleness {
  if (!observedAt) {
    return {
      observedAt: null,
      daysSinceObservation: null,
      isStale: false,
      label: "Not observed yet",
    };
  }

  const daysSinceObservation = differenceInCalendarDays(now, observedAt);
  const isStale = daysSinceObservation >= staleAfterDays;

  return {
    observedAt,
    daysSinceObservation,
    isStale,
    label: `${daysSinceObservation} days ago${isStale ? " · stale" : ""}`,
  };
}

function differenceInCalendarDays(later: Date, earlier: Date) {
  const laterUtc = Date.UTC(
    later.getFullYear(),
    later.getMonth(),
    later.getDate(),
  );
  const earlierUtc = Date.UTC(
    earlier.getFullYear(),
    earlier.getMonth(),
    earlier.getDate(),
  );

  return Math.max(
    0,
    Math.floor((laterUtc - earlierUtc) / (24 * 60 * 60 * 1000)),
  );
}

function action(
  kind: NextActionKind,
  label: string,
  href: string,
  priority: NextAction["priority"],
): NextAction {
  return { kind, label, href, priority };
}
