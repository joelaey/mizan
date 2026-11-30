"use client";

import { Info } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { StatusBadge } from "@/components/mizan/status-badge";
import {
  FAIRNESS_THRESHOLDS,
  getStatus,
  type FairnessMetricName,
} from "@/lib/config/fairness";

function formatThresholdText(metricName: FairnessMetricName): string {
  const threshold = FAIRNESS_THRESHOLDS[metricName];
  if (threshold.direction === "lower_is_better") {
    return `Ambang batas: ≤ ${threshold.okMax.toFixed(2)} (Adil), ≤ ${threshold.warningMax.toFixed(2)} (Perlu perhatian)`;
  }
  return `Ambang batas: ≥ ${threshold.okMin.toFixed(2)} (Adil), ≥ ${threshold.warningMin.toFixed(2)} (Perlu perhatian)`;
}

export function MetricCard({
  metricName,
  label,
  value,
  description,
}: {
  metricName: FairnessMetricName;
  label: string;
  value: number;
  description: string;
}) {
  const status = getStatus(metricName, value);
  const thresholdText = formatThresholdText(metricName);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <CardTitle className="text-sm font-medium">{label}</CardTitle>
            <Tooltip>
              <TooltipTrigger
                className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Penjelasan ${label}`}
              >
                <Info className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent>{description}</TooltipContent>
            </Tooltip>
          </div>
          <StatusBadge status={status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-1.5">
        <p className="text-3xl font-semibold tabular-nums tracking-tight">
          {value.toFixed(3)}
        </p>
        <CardDescription className="text-xs">{thresholdText}</CardDescription>
      </CardContent>
    </Card>
  );
}
