"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Minus,
  SlidersHorizontal,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Skeleton } from "@/components/ui/skeleton";
import { TradeoffChart } from "@/components/charts/tradeoff-chart";
import { MetricCard } from "@/components/mizan/metric-card";
import { ApiClientError } from "@/lib/api/client";
import { useRunDebias, useTradeoff } from "@/lib/api/hooks";
import type { DebiasResult } from "@/lib/schemas";
import { useSession } from "@/lib/state/session";

type DebiasMethod = "reweighing" | "exponentiated_gradient";

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.apiError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Gagal menjalankan proses debiasing.";
}

function DeltaBadge({
  before,
  after,
  higherIsBetter = false,
}: {
  before: number;
  after: number;
  higherIsBetter?: boolean;
}) {
  const diff = after - before;
  const pct = before !== 0 ? (diff / Math.abs(before)) * 100 : 0;
  const absPct = Math.abs(pct).toFixed(1);

  if (Math.abs(diff) < 1e-6) {
    return (
      <Badge variant="outline" className="gap-1 text-xs">
        <Minus className="size-3" />
        0.0%
      </Badge>
    );
  }

  const isUp = diff > 0;
  const isImproved = higherIsBetter ? isUp : !isUp;
  const Icon = isUp ? ArrowUp : ArrowDown;

  return (
    <Badge
      variant="outline"
      className={
        isImproved
          ? "gap-1 border-emerald-500/30 bg-emerald-500/15 text-xs text-emerald-700 dark:text-emerald-300"
          : "gap-1 border-amber-500/30 bg-amber-500/15 text-xs text-amber-700 dark:text-amber-300"
      }
    >
      <Icon className="size-3" />
      {isUp ? "+" : "-"}
      {absPct}%
    </Badge>
  );
}

export function DebiasLab() {
  const session = useSession();
  const attributes =
    session.sensitiveAttributes.length > 0
      ? session.sensitiveAttributes
      : ["gender", "wilayah"];

  const [method, setMethod] = useState<DebiasMethod>("reweighing");
  const [sensitiveAttr, setSensitiveAttr] = useState<string>(attributes[0]);
  const [eps, setEps] = useState<number>(0.05);
  const [debiasResult, setDebiasResult] = useState<DebiasResult | null>(
    session.lastDebias
  );

  const activeAttr = attributes.includes(sensitiveAttr)
    ? sensitiveAttr
    : attributes[0];

  const targetModelId = session.originalModelId ?? session.modelId;

  const debiasMutation = useRunDebias();
  const tradeoffQuery = useTradeoff(
    targetModelId
      ? { modelId: targetModelId, sensitiveAttribute: activeAttr }
      : undefined
  );

  async function handleRunDebias() {
    if (!targetModelId) return;

    const result = await debiasMutation.mutateAsync({
      modelId: targetModelId,
      sensitiveAttribute: activeAttr,
      method,
      eps: method === "exponentiated_gradient" ? eps : undefined,
    });

    setDebiasResult(result);
    session.setSession({
      originalModelId: targetModelId,
      debiasId: result.debiasId,
      lastDebias: result,
    });
  }

  function handleActivateDebiasedModel() {
    if (!debiasResult) return;
    session.setSession({
      originalModelId: session.originalModelId ?? debiasResult.modelId,
      modelId: debiasResult.debiasedModelId,
      debiasId: debiasResult.debiasId,
      lastDebias: debiasResult,
    });
  }

  function handleRestoreOriginalModel() {
    if (!session.originalModelId) return;
    session.setSession({
      modelId: session.originalModelId,
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Debias Lab</h1>
        <p className="text-sm text-muted-foreground">
          Uji metode mitigasi bias dan bandingkan performa model sebelum serta
          sesudah debiasing.
        </p>
      </div>

      {!session.modelId && (
        <Alert>
          <SlidersHorizontal className="size-4" />
          <AlertTitle>Belum ada model yang aktif</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Pilih dataset dan latih model terlebih dahulu untuk menjalankan
              debiasing.
            </span>
            <Link href="/data" className={buttonVariants({ size: "sm" })}>
              Ke Halaman Data & Model
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Panel Pengaturan */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pengaturan Mitigasi Bias</CardTitle>
          <CardDescription>
            Pilih metode debiasing dan atribut sensitif target.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="debias-method">Metode Debiasing</Label>
              <Select
                value={method}
                onValueChange={(val) => {
                  if (val === "reweighing" || val === "exponentiated_gradient") {
                    setMethod(val);
                  }
                }}
              >
                <SelectTrigger id="debias-method" className="w-full">
                  <SelectValue placeholder="Pilih metode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reweighing">
                    Reweighing (reweighing)
                  </SelectItem>
                  <SelectItem value="exponentiated_gradient">
                    Exponentiated Gradient (exponentiated_gradient)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="debias-attribute">Atribut Sensitif Target</Label>
              <Select
                value={activeAttr}
                onValueChange={(val) => {
                  if (val) setSensitiveAttr(val);
                }}
              >
                <SelectTrigger id="debias-attribute" className="w-full">
                  <SelectValue placeholder="Pilih atribut sensitif" />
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

          {method === "exponentiated_gradient" && (
            <div className="space-y-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between text-sm">
                <Label htmlFor="debias-eps">
                  Parameter Toleransi Keadilan (eps)
                </Label>
                <span className="font-mono font-medium tabular-nums">
                  {eps.toFixed(2)}
                </span>
              </div>
              <input
                id="debias-eps"
                type="range"
                min={0.01}
                max={0.2}
                step={0.01}
                value={eps}
                onChange={(e) => setEps(Number(e.target.value))}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0.01 (ketat)</span>
                <span>0.20 (longgar)</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={!targetModelId || debiasMutation.isPending}
              onClick={() => void handleRunDebias()}
            >
              {debiasMutation.isPending
                ? "Memproses Debiasing..."
                : "Jalankan Debiasing"}
            </Button>
            {debiasResult && (
              session.modelId === debiasResult.debiasedModelId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRestoreOriginalModel}
                >
                  Kembalikan Model Awal
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleActivateDebiasedModel}
                >
                  Gunakan Model Hasil Debias sebagai Model Aktif
                </Button>
              )
            )}
            {session.debiasId && (
              <span className="text-xs text-muted-foreground">
                Debias terakhir: {session.debiasId}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {debiasMutation.isError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Debiasing gagal</AlertTitle>
          <AlertDescription>
            {extractErrorMessage(debiasMutation.error)}
          </AlertDescription>
        </Alert>
      )}

      {debiasMutation.isPending && (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
        </div>
      )}

      {/* Hasil Before vs After */}
      {debiasResult && !debiasMutation.isPending && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Perbandingan Akurasi (Sebelum vs Sesudah)
              </CardTitle>
              <CardDescription>{debiasResult.summary}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs text-muted-foreground">Sebelum</p>
                <p className="text-2xl font-semibold tabular-nums">
                  {(debiasResult.before.accuracy * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Sesudah</p>
                <p className="text-2xl font-semibold tabular-nums">
                  {(debiasResult.after.accuracy * 100).toFixed(1)}%
                </p>
              </div>
              <DeltaBadge
                before={debiasResult.before.accuracy}
                after={debiasResult.after.accuracy}
                higherIsBetter
              />
            </CardContent>
          </Card>

          {/* Tiga metrik berdampingan: Sebelum vs Sesudah */}
          <div className="space-y-4">
            {[
              {
                key: "demographicParityDifference" as const,
                label: "Demographic Parity Difference",
                description:
                  "Selisih tingkat persetujuan antar kelompok. Nilai mendekati 0 lebih seimbang.",
                higherIsBetter: false,
              },
              {
                key: "equalizedOddsDifference" as const,
                label: "Equalized Odds Difference",
                description:
                  "Selisih maksimum TPR dan FPR antar kelompok. Nilai mendekati 0 lebih adil.",
                higherIsBetter: false,
              },
              {
                key: "disparateImpactRatio" as const,
                label: "Disparate Impact Ratio",
                description:
                  "Rasio tingkat persetujuan antar kelompok. Nilai mendekati 1,0 lebih adil.",
                higherIsBetter: true,
              },
            ].map((item) => (
              <div key={item.key} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-medium">{item.label}</h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Selisih:</span>
                    <DeltaBadge
                      before={debiasResult.before[item.key]}
                      after={debiasResult.after[item.key]}
                      higherIsBetter={item.higherIsBetter}
                    />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <MetricCard
                    metricName={item.key}
                    label="Sebelum Debias"
                    value={debiasResult.before[item.key]}
                    description={item.description}
                  />
                  <MetricCard
                    metricName={item.key}
                    label="Sesudah Debias"
                    value={debiasResult.after[item.key]}
                    description={item.description}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grafik Trade-off */}
      {session.modelId && (
        <>
          {tradeoffQuery.isError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Gagal memuat grafik trade-off</AlertTitle>
              <AlertDescription>
                {extractErrorMessage(tradeoffQuery.error)}
              </AlertDescription>
            </Alert>
          )}
          {tradeoffQuery.isPending && (
            <Skeleton className="h-80 w-full rounded-xl" />
          )}
          {tradeoffQuery.data && !tradeoffQuery.isPending && (
            <TradeoffChart data={tradeoffQuery.data} />
          )}
        </>
      )}
    </div>
  );
}
