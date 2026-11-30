"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Scale } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GroupBarChart } from "@/components/mizan/group-bar-chart";
import { MetricCard } from "@/components/mizan/metric-card";
import { runAudit } from "@/lib/api";
import { ApiClientError } from "@/lib/api/client";
import { useSession } from "@/lib/state/session";

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.apiError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Gagal memuat hasil audit.";
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function AuditDashboard() {
  const { modelId, sensitiveAttributes } = useSession();
  const attributes =
    sensitiveAttributes.length > 0
      ? sensitiveAttributes
      : ["gender", "wilayah"];

  const [selectedAttr, setSelectedAttr] = useState<string>(attributes[0]);
  const activeAttr = attributes.includes(selectedAttr)
    ? selectedAttr
    : attributes[0];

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
        <h1 className="text-2xl font-semibold tracking-tight">Audit</h1>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Scale className="size-5 text-muted-foreground" />
              <CardTitle className="text-base">
                Belum ada model yang aktif
              </CardTitle>
            </div>
            <CardDescription>
              Pilih dataset dan latih model terlebih dahulu untuk menjalankan
              audit keadilan algoritma.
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
        <h1 className="text-2xl font-semibold tracking-tight">Audit</h1>
        <p className="text-sm text-muted-foreground">
          Evaluasi keadilan model <span className="font-medium">{modelId}</span>{" "}
          berdasarkan atribut sensitif.
        </p>
      </div>

      <Tabs
        value={activeAttr}
        onValueChange={(value) => {
          if (typeof value === "string" && value.length > 0) {
            setSelectedAttr(value);
          }
        }}
      >
        <TabsList className="flex-wrap">
          {attributes.map((attr) => (
            <TabsTrigger key={attr} value={attr} className="capitalize">
              {attr}
            </TabsTrigger>
          ))}
        </TabsList>

        {attributes.map((attr) => (
          <TabsContent key={attr} value={attr} className="mt-4 space-y-6">
            {auditQuery.isError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Gagal menjalankan audit</AlertTitle>
                <AlertDescription>
                  {extractErrorMessage(auditQuery.error)}
                </AlertDescription>
              </Alert>
            )}

            {auditQuery.isPending && (
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <Skeleton className="h-32 w-full rounded-xl" />
                  <Skeleton className="h-32 w-full rounded-xl" />
                  <Skeleton className="h-32 w-full rounded-xl" />
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Skeleton className="h-80 w-full rounded-xl" />
                  <Skeleton className="h-80 w-full rounded-xl" />
                </div>
                <Skeleton className="h-48 w-full rounded-xl" />
              </div>
            )}

            {auditQuery.data && !auditQuery.isPending && (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <MetricCard
                    metricName="demographicParityDifference"
                    label="Demographic Parity Difference"
                    value={
                      auditQuery.data.metrics.demographicParityDifference
                    }
                    description="Selisih tingkat persetujuan (approval rate) antar kelompok. Nilai mendekati 0 berarti lebih seimbang."
                  />
                  <MetricCard
                    metricName="equalizedOddsDifference"
                    label="Equalized Odds Difference"
                    value={auditQuery.data.metrics.equalizedOddsDifference}
                    description="Selisih maksimum antara True Positive Rate dan False Positive Rate antar kelompok."
                  />
                  <MetricCard
                    metricName="disparateImpactRatio"
                    label="Disparate Impact Ratio"
                    value={auditQuery.data.metrics.disparateImpactRatio}
                    description="Rasio tingkat persetujuan kelompok minoritas terhadap kelompok mayoritas. Nilai ideal mendekati 1,0."
                  />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <GroupBarChart
                    title="Approval Rate per Kelompok"
                    description="Proporsi pengajuan pembiayaan yang disetujui pada tiap kelompok."
                    data={auditQuery.data.groupStats}
                    bars={[
                      {
                        dataKey: "positiveRate",
                        name: "Approval Rate",
                        color: "var(--chart-1)",
                      },
                    ]}
                  />
                  <GroupBarChart
                    title="TPR vs FPR per Kelompok"
                    description="Perbandingan True Positive Rate (TPR) dan False Positive Rate (FPR)."
                    data={auditQuery.data.groupStats}
                    bars={[
                      {
                        dataKey: "truePositiveRate",
                        name: "TPR",
                        color: "var(--chart-1)",
                      },
                      {
                        dataKey: "falsePositiveRate",
                        name: "FPR",
                        color: "var(--chart-2)",
                      },
                    ]}
                  />
                </div>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">
                      Rincian Metrik per Kelompok
                    </CardTitle>
                    <CardDescription>{auditQuery.data.summary}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Kelompok</TableHead>
                            <TableHead className="text-right">
                              Jumlah (n)
                            </TableHead>
                            <TableHead className="text-right">
                              Approval Rate
                            </TableHead>
                            <TableHead className="text-right">TPR</TableHead>
                            <TableHead className="text-right">FPR</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {auditQuery.data.groupStats.map((row) => (
                            <TableRow key={row.group}>
                              <TableCell className="font-medium">
                                {row.group}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {row.count}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {formatPercent(row.positiveRate)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {formatPercent(row.truePositiveRate)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {formatPercent(row.falsePositiveRate)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
