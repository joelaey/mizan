"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, BookOpen, Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/mizan/status-badge";
import { runAudit } from "@/lib/api";
import { ApiClientError } from "@/lib/api/client";
import {
  getStatus,
  type FairnessMetricName,
  type FairnessStatus,
} from "@/lib/config/fairness";
import { getMaqashidContent } from "@/lib/config/maqashid";
import type { MaqashidMetric, MaqashidSource } from "@/lib/schemas/maqashid";
import { useSession } from "@/lib/state/session";

const METRIC_MAP: Record<
  MaqashidMetric,
  { key: FairnessMetricName; label: string }
> = {
  demographic_parity_difference: {
    key: "demographicParityDifference",
    label: "Demographic Parity Difference",
  },
  equalized_odds_difference: {
    key: "equalizedOddsDifference",
    label: "Equalized Odds Difference",
  },
  disparate_impact_ratio: {
    key: "disparateImpactRatio",
    label: "Disparate Impact Ratio",
  },
};

const SOURCE_TYPE_LABEL: Record<MaqashidSource["type"], string> = {
  quran: "Al-Qur'an",
  hadith: "Hadis",
  qaidah: "Kaidah Fikih",
  fatwa: "Fatwa",
};

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.apiError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Gagal memuat hasil audit.";
}

function getOverallVerdict(statuses: FairnessStatus[]): {
  label: string;
  status: FairnessStatus;
} {
  if (statuses.includes("danger")) {
    return { label: "Perlu mitigasi", status: "danger" };
  }
  if (statuses.includes("warning")) {
    return { label: "Perlu pemantauan", status: "warning" };
  }
  return { label: "Sesuai ambang keadilan", status: "ok" };
}

export function MaqashidLens() {
  const { modelId, sensitiveAttributes } = useSession();
  const attributes =
    sensitiveAttributes.length > 0
      ? sensitiveAttributes
      : ["gender", "wilayah"];

  const [selectedAttr, setSelectedAttr] = useState<string>(attributes[0]);
  const activeAttr = attributes.includes(selectedAttr)
    ? selectedAttr
    : attributes[0];

  const maqashidContent = getMaqashidContent();

  const auditQuery = useQuery({
    queryKey: ["audit", modelId, activeAttr],
    queryFn: () =>
      runAudit({
        modelId: modelId!,
        sensitiveAttribute: activeAttr,
      }),
    enabled: Boolean(modelId && activeAttr),
  });

  if (!modelId) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Maqashid Lens</h1>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BookOpen className="size-5 text-muted-foreground" />
              <CardTitle className="text-base">
                Belum ada model yang aktif
              </CardTitle>
            </div>
            <CardDescription>
              Pilih dataset dan latih model terlebih dahulu untuk melihat
              tinjauan Maqashid Syariah terhadap hasil audit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/data" className={buttonVariants()}>
              Ke Halaman Data & Model
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const metricStatuses: FairnessStatus[] = auditQuery.data
    ? [
        getStatus(
          "demographicParityDifference",
          auditQuery.data.metrics.demographicParityDifference
        ),
        getStatus(
          "equalizedOddsDifference",
          auditQuery.data.metrics.equalizedOddsDifference
        ),
        getStatus(
          "disparateImpactRatio",
          auditQuery.data.metrics.disparateImpactRatio
        ),
      ]
    : [];

  const verdict = getOverallVerdict(metricStatuses);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Maqashid Lens
          </h1>
          <p className="text-sm text-muted-foreground">
            Pembacaan etis terhadap hasil audit model{" "}
            <span className="font-medium">{modelId}</span>.
          </p>
        </div>

        <div className="w-full space-y-1.5 sm:w-56">
          <Label htmlFor="maqashid-attr">Atribut Sensitif</Label>
          <Select
            value={activeAttr}
            onValueChange={(val) => {
              if (val) setSelectedAttr(val);
            }}
          >
            <SelectTrigger id="maqashid-attr" className="w-full">
              <SelectValue placeholder="Pilih atribut" />
            </SelectTrigger>
            <SelectContent>
              {attributes.map((attr) => (
                <SelectItem key={attr} value={attr}>
                  {attr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {auditQuery.isError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Gagal memuat hasil audit</AlertTitle>
          <AlertDescription>
            {extractErrorMessage(auditQuery.error)}
          </AlertDescription>
        </Alert>
      )}

      {auditQuery.isPending && (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      )}

      {auditQuery.data && !auditQuery.isPending && (
        <>
          <Card>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Putusan Keseluruhan</CardTitle>
                <StatusBadge status={verdict.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xl font-semibold">{verdict.label}</p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Info className="size-3.5 shrink-0" />
                <span>Ini alat bantu audit, bukan fatwa.</span>
              </p>
            </CardContent>
          </Card>

          {maqashidContent.rules.length === 0 ? (
            <Alert>
              <AlertCircle className="size-4" />
              <AlertTitle>Konten belum tersedia</AlertTitle>
              <AlertDescription>
                Konten Maqashid belum diisi oleh tim (content/maqashid.json)
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {maqashidContent.rules.map((rule) => {
                const mapped = METRIC_MAP[rule.metric];
                const value = auditQuery.data.metrics[mapped.key];
                const status = getStatus(mapped.key, value);

                return (
                  <Card key={rule.id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-base">
                              {rule.principle}
                            </CardTitle>
                            <Badge variant="secondary">{rule.maqasid}</Badge>
                          </div>
                          <CardDescription>
                            Metrik: {mapped.label} ({value.toFixed(3)})
                          </CardDescription>
                        </div>
                        <StatusBadge status={status} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm leading-relaxed">
                        {rule.narrative[status]}
                      </p>

                      {rule.sources.length > 0 && (
                        <>
                          <Separator />
                          <div className="space-y-2">
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Daftar Dalil / Sumber
                            </p>
                            <ul className="space-y-2">
                              {rule.sources.map((src, idx) => (
                                <li
                                  key={`${rule.id}-src-${idx}`}
                                  className="rounded-lg border border-border bg-muted/30 p-3 text-sm"
                                >
                                  <div className="mb-1 flex flex-wrap items-center gap-2">
                                    <Badge variant="outline">
                                      {SOURCE_TYPE_LABEL[src.type]}
                                    </Badge>
                                    <span className="text-xs font-medium text-muted-foreground">
                                      {src.reference}
                                    </span>
                                  </div>
                                  {src.text_ar && (
                                    <p
                                      dir="rtl"
                                      lang="ar"
                                      className="mb-1 text-base leading-relaxed"
                                    >
                                      {src.text_ar}
                                    </p>
                                  )}
                                  <p className="text-sm text-foreground/90">
                                    {src.text_id}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
