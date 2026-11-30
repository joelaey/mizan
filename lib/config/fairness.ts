export type FairnessStatus = "ok" | "warning" | "danger";

export type FairnessMetricName =
  | "demographicParityDifference"
  | "equalizedOddsDifference"
  | "disparateImpactRatio";

export interface UpperBoundThreshold {
  direction: "lower_is_better";
  okMax: number;
  warningMax: number;
}

export interface LowerBoundThreshold {
  direction: "higher_is_better";
  okMin: number;
  warningMin: number;
}

export type MetricThreshold = UpperBoundThreshold | LowerBoundThreshold;

export const FAIRNESS_THRESHOLDS: Record<FairnessMetricName, MetricThreshold> = {
  demographicParityDifference: {
    direction: "lower_is_better",
    okMax: 0.1,
    warningMax: 0.2,
  },
  equalizedOddsDifference: {
    direction: "lower_is_better",
    okMax: 0.1,
    warningMax: 0.2,
  },
  disparateImpactRatio: {
    direction: "higher_is_better",
    okMin: 0.8,
    warningMin: 0.6,
  },
};

export function getStatus(
  metricName: FairnessMetricName,
  value: number
): FairnessStatus {
  const threshold = FAIRNESS_THRESHOLDS[metricName];

  if (threshold.direction === "lower_is_better") {
    if (value <= threshold.okMax) return "ok";
    if (value <= threshold.warningMax) return "warning";
    return "danger";
  }

  if (value >= threshold.okMin) return "ok";
  if (value >= threshold.warningMin) return "warning";
  return "danger";
}
