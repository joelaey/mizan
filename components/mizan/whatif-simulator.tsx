"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
import { Input } from "@/components/ui/input";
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
import { ApiClientError } from "@/lib/api/client";
import { useDataset, useRunWhatIf } from "@/lib/api/hooks";
import type { DatasetColumn, WhatIfResult } from "@/lib/schemas";
import { useSession } from "@/lib/state/session";

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.apiError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Gagal menjalankan simulasi What-If.";
}

function decisionLabel(d: "approved" | "rejected"): string {
  return d === "approved" ? "Disetujui" : "Ditolak";
}

function getDistinctValues(col: DatasetColumn): string[] {
  if (!col.sampleValues) return [];
  return [...new Set(col.sampleValues.map(String))];
}

export function WhatIfSimulator() {
  const { modelId, datasetId, sensitiveAttributes } = useSession();
  const datasetQuery = useDataset(datasetId ?? undefined);
  const whatIfMutation = useRunWhatIf();

  const [features, setFeatures] = useState<Record<string, string | number | boolean>>({});
  const [selectedSensitiveAttr, setSelectedSensitiveAttr] = useState<string>("");
  const [counterfactualValue, setCounterfactualValue] = useState<string>("");
  const [result, setResult] = useState<WhatIfResult | null>(null);

  const dataset = datasetQuery.data;
  const attrs = useMemo(() => {
    const rawAttrs =
      sensitiveAttributes.length > 0
        ? sensitiveAttributes
        : dataset?.sensitiveAttributes ?? [];
    if (!dataset) return rawAttrs;
    const categoricalAttrs = rawAttrs.filter((attr) => {
      const col = dataset.columns.find((c) => c.name === attr);
      return col && (col.type === "categorical" || col.type === "boolean");
    });
    return categoricalAttrs.length > 0 ? categoricalAttrs : rawAttrs;
  }, [dataset, sensitiveAttributes]);

  const featureColumns = useMemo(() => {
    if (!dataset) return [];
    return dataset.columns.filter(
      (col) => col.name !== dataset.targetColumn
    );
  }, [dataset]);

  const selectedSensitiveColumn = useMemo(() => {
    if (!dataset || !selectedSensitiveAttr) return null;
    return dataset.columns.find((col) => col.name === selectedSensitiveAttr) ?? null;
  }, [dataset, selectedSensitiveAttr]);

  function handleFeatureChange(
    name: string,
    value: string,
    colType: DatasetColumn["type"]
  ) {
    setFeatures((prev) => {
      let parsed: string | number | boolean = value;
      if (colType === "numeric") {
        const num = Number(value);
        parsed = Number.isFinite(num) ? num : value;
      } else if (colType === "boolean") {
        parsed = value === "true";
      }
      return { ...prev, [name]: parsed };
    });
  }

  async function handlePredict() {
    if (!modelId) return;

    const finalFeatures = { ...features };
    if (selectedSensitiveAttr && counterfactualValue) {
      finalFeatures[selectedSensitiveAttr] = counterfactualValue;
    }

    const res = await whatIfMutation.mutateAsync({
      modelId,
      features: finalFeatures,
      sensitiveAttribute: selectedSensitiveAttr || undefined,
    });
    setResult(res);
  }

  if (!modelId || !datasetId) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          Simulasi What-If
        </h1>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FlaskConical className="size-5 text-muted-foreground" />
              <CardTitle className="text-base">
                Belum ada model yang aktif
              </CardTitle>
            </div>
            <CardDescription>
              Pilih dataset dan latih model terlebih dahulu untuk menjalankan
              simulasi What-If.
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

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Simulasi What-If
        </h1>
        <p className="text-sm text-muted-foreground">
          Simulasi keputusan pembiayaan untuk pemohon sintetis dan uji dampak
          perubahan atribut sensitif.
        </p>
      </div>

      {datasetQuery.isPending && (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      )}

      {datasetQuery.isError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Gagal memuat dataset</AlertTitle>
          <AlertDescription>
            {extractErrorMessage(datasetQuery.error)}
          </AlertDescription>
        </Alert>
      )}

      {dataset && (
        <>
          {/* Form Pemohon Sintetis */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Data Pemohon Sintetis
              </CardTitle>
              <CardDescription>
                Isi fitur pemohon berdasarkan kolom dataset{" "}
                <span className="font-medium">{dataset.name}</span>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featureColumns.map((col) => {
                  const distinctValues = getDistinctValues(col);

                  return (
                    <div key={col.name} className="space-y-1.5">
                      <Label htmlFor={`feat-${col.name}`}>
                        {col.name}
                        <span className="ml-1.5 text-xs text-muted-foreground">
                          ({col.type})
                        </span>
                      </Label>

                      {col.type === "numeric" ? (
                        <Input
                          id={`feat-${col.name}`}
                          type="number"
                          placeholder={
                            distinctValues.length > 0
                              ? `mis. ${distinctValues[0]}`
                              : "0"
                          }
                          value={
                            features[col.name] !== undefined
                              ? String(features[col.name])
                              : ""
                          }
                          onChange={(e) =>
                            handleFeatureChange(
                              col.name,
                              e.target.value,
                              col.type
                            )
                          }
                        />
                      ) : col.type === "boolean" ? (
                        <Select
                          value={
                            features[col.name] !== undefined
                              ? String(features[col.name])
                              : ""
                          }
                          onValueChange={(val) => {
                            if (val !== null)
                              handleFeatureChange(col.name, val, col.type);
                          }}
                        >
                          <SelectTrigger
                            id={`feat-${col.name}`}
                            className="w-full"
                          >
                            <SelectValue placeholder="Pilih" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="true">Ya (true)</SelectItem>
                            <SelectItem value="false">Tidak (false)</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Select
                          value={
                            features[col.name] !== undefined
                              ? String(features[col.name])
                              : ""
                          }
                          onValueChange={(val) => {
                            if (val !== null)
                              handleFeatureChange(col.name, val, col.type);
                          }}
                        >
                          <SelectTrigger
                            id={`feat-${col.name}`}
                            className="w-full"
                          >
                            <SelectValue placeholder="Pilih nilai" />
                          </SelectTrigger>
                          <SelectContent>
                            {distinctValues.map((val) => (
                              <SelectItem key={val} value={val}>
                                {val}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Panel Counterfactual */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Uji Counterfactual (Atribut Sensitif)
              </CardTitle>
              <CardDescription>
                Pilih satu atribut sensitif dan ubah nilainya untuk menguji
                apakah keputusan berubah.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cf-attr">Atribut Sensitif</Label>
                  <Select
                    value={selectedSensitiveAttr}
                    onValueChange={(val) => {
                      if (val) {
                        setSelectedSensitiveAttr(val);
                        setCounterfactualValue("");
                      }
                    }}
                  >
                    <SelectTrigger id="cf-attr" className="w-full">
                      <SelectValue placeholder="Pilih atribut" />
                    </SelectTrigger>
                    <SelectContent>
                      {attrs.map((attr) => (
                        <SelectItem key={attr} value={attr}>
                          {attr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cf-value">Nilai Alternatif</Label>
                  {selectedSensitiveColumn ? (
                    <Select
                      value={counterfactualValue}
                      onValueChange={(val) => {
                        if (val) setCounterfactualValue(val);
                      }}
                    >
                      <SelectTrigger id="cf-value" className="w-full">
                        <SelectValue placeholder="Pilih nilai" />
                      </SelectTrigger>
                      <SelectContent>
                        {getDistinctValues(selectedSensitiveColumn).map(
                          (val) => (
                            <SelectItem key={val} value={val}>
                              {val}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="cf-value"
                      disabled
                      placeholder="Pilih atribut sensitif terlebih dahulu"
                    />
                  )}
                </div>
              </div>

              <Button
                type="button"
                disabled={!modelId || whatIfMutation.isPending}
                onClick={() => void handlePredict()}
              >
                {whatIfMutation.isPending ? "Memproses..." : "Prediksi"}
              </Button>
            </CardContent>
          </Card>

          {whatIfMutation.isError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Simulasi gagal</AlertTitle>
              <AlertDescription>
                {extractErrorMessage(whatIfMutation.error)}
              </AlertDescription>
            </Alert>
          )}

          {whatIfMutation.isPending && (
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
          )}

          {/* Hasil */}
          {result && !whatIfMutation.isPending && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Keputusan Asli</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Badge
                      variant="outline"
                      className={
                        (result.baselineDecision ?? result.decision) ===
                        "approved"
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300"
                      }
                    >
                      {decisionLabel(
                        result.baselineDecision ?? result.decision
                      )}
                    </Badge>
                    <p className="text-2xl font-semibold tabular-nums">
                      {(
                        (result.baselineProbability ?? result.probability) * 100
                      ).toFixed(1)}
                      %
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Probabilitas persetujuan
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">
                      Keputusan Setelah Atribut Sensitif Diubah
                    </CardTitle>
                    {result.changedAttribute && (
                      <CardDescription>
                        Atribut diubah: {result.changedAttribute}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Badge
                      variant="outline"
                      className={
                        result.decision === "approved"
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300"
                      }
                    >
                      {decisionLabel(result.decision)}
                    </Badge>
                    <p className="text-2xl font-semibold tabular-nums">
                      {(result.probability * 100).toFixed(1)}%
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Probabilitas persetujuan
                    </p>
                  </CardContent>
                </Card>
              </div>

              {result.changed === true && (
                <Alert variant="destructive">
                  <XCircle className="size-4" />
                  <AlertTitle>Indikasi Bias Terdeteksi</AlertTitle>
                  <AlertDescription>
                    Keputusan berubah hanya karena atribut sensitif diubah. Ini
                    indikasi bias.
                  </AlertDescription>
                </Alert>
              )}

              {result.changed === false && (
                <Alert>
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <AlertTitle>Tidak Ada Indikasi Bias</AlertTitle>
                  <AlertDescription>
                    Keputusan tetap sama meskipun atribut sensitif diubah. Model
                    tidak menunjukkan bias untuk skenario ini.
                  </AlertDescription>
                </Alert>
              )}

              <p className="text-sm text-muted-foreground">
                {result.explanation}
              </p>

              {result.topFactors && result.topFactors.length > 0 && (
                <>
                  <Separator />
                  <Card className="min-w-0">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">
                        Faktor Paling Berpengaruh
                      </CardTitle>
                      <CardDescription>
                        Tingkat kepentingan fitur terhadap keputusan model.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="min-w-0">
                      <div
                        className="h-[220px] w-full min-w-0"
                        role="img"
                        aria-label="Grafik faktor paling berpengaruh"
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={result.topFactors}
                            layout="vertical"
                            margin={{
                              top: 4,
                              right: 24,
                              left: 8,
                              bottom: 4,
                            }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              className="stroke-border"
                              horizontal={false}
                            />
                            <XAxis
                              type="number"
                              domain={[0, "auto"]}
                              tickFormatter={(val: number) =>
                                `${(val * 100).toFixed(0)}%`
                              }
                              tick={{ fontSize: 12 }}
                              className="fill-muted-foreground"
                            />
                            <YAxis
                              type="category"
                              dataKey="feature"
                              width={130}
                              tick={{ fontSize: 12 }}
                              className="fill-muted-foreground"
                            />
                            <Tooltip
                              formatter={(value) => {
                                const num =
                                  typeof value === "number"
                                    ? value
                                    : Number(value);
                                return Number.isFinite(num)
                                  ? `${(num * 100).toFixed(1)}%`
                                  : String(value);
                              }}
                              contentStyle={{
                                backgroundColor: "var(--popover)",
                                borderColor: "var(--border)",
                                color: "var(--popover-foreground)",
                                borderRadius: "0.5rem",
                                fontSize: "0.75rem",
                              }}
                            />
                            <Bar
                              dataKey="importance"
                              name="Kepentingan"
                              fill="var(--chart-1)"
                              radius={[0, 4, 4, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
