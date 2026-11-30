import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { FairnessStatus } from "@/lib/config/fairness";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  FairnessStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    className: string;
  }
> = {
  ok: {
    label: "Adil",
    icon: CheckCircle2,
    className:
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    label: "Perlu perhatian",
    icon: AlertTriangle,
    className:
      "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  danger: {
    label: "Bias tinggi",
    icon: XCircle,
    className:
      "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: FairnessStatus;
  className?: string;
}) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("gap-1 font-medium", config.className, className)}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}
