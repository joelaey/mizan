"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Printer } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/mizan/status-badge";
import { runAudit, runDebias } from "@/lib/api";
import { ApiClientError } from "@/lib/api/client";
import {
  FAIRNESS_THRESHOLDS,
  getStatus,
  type FairnessMetricName,
  type FairnessStatus,
} from "@/lib/config/fairness";
import { getMaqashidContent } from "@/lib/config/maqashid";
import { useSession } from "@/lib/state/session";

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.apiError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Gagal memuat data.";
}

function formatDate(): string {
  return new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getOverallVerdict(statuses: FairnessStatus[]): string {
  if (statuses.includes("danger")) return "Perlu mitigasi";
  if (statuses.includes("warning")) return "Perlu pemantauan";
  return "Sesuai ambang keadilan";
}

function formatThreshold(metricName: FairnessMetricName): string {
  const t = FAIRNESS_THRESHOLDS[metricName];
  if (t.direction === "lower_is_better") {
    return `≤ ${t.okMax} (Adil), ≤ ${t.warningMax} (Perlu perhatian)`;
  }
  return `≥ ${t.okMin} (Adil), ≥ ${t.warningMin} (Perlu perhatian)`;
}

const METRICS: Array<{
  key: FairnessMetricName;
  label: string;
}> = [
  {
    key: "demographicParityDifference",
    label: "Demographic Parity Difference",
  },
  {
    key: "equalizedOddsDifference",
    label: "Equalized Odds Difference",
  },
  {
    key: "disparateImpactRatio",
    label: "Disparate Impact Ratio",
  },
];

export default function LaporanPage() {
  const { modelId, datasetId, sensitiveAttributes } = useSession();

  const primaryAttr =
    sensitiveAttributes.length > 0 ? sensitiveAttributes[0] : "gender";

  const auditQuery = useQuery({
    queryKey: ["audit", modelId, primaryAttr],
    queryFn: () =>
      runAudit({
        modelId: modelId!,
        sensitiveAttribute: primaryAttr,
      }),
    enabled: Boolean(modelId),
  });

  const debiasQuery = useQuery({
    queryKey: ["debias-report", modelId, primaryAttr],
    queryFn: () =>
      runDebias({
        modelId: modelId!,
        sensitiveAttribute: primaryAttr,
        method: "reweighing",
      }),
    enabled: Boolean(modelId),
  });

  const maqashidContent = getMaqashidContent();

  const auditMetrics = auditQuery.data?.metrics;
  const metricStatuses: FairnessStatus[] = auditMetrics
    ? METRICS.map((m) => getStatus(m.key, auditMetrics[m.key]))
    : [];
  const verdict = getOverallVerdict(metricStatuses);

  const maqashidVerdict =
    maqashidContent.rules.length > 0
      ? verdict
      : "Konten Maqashid belum diisi oleh tim";

  if (!modelId || !datasetId) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Laporan</h1>
        <Alert>
          <AlertCircle className="size-4" />
          <AlertTitle>Belum ada model aktif</AlertTitle>
          <AlertDescription>
            Latih model dan jalankan audit terlebih dahulu untuk membuat
            laporan.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const isLoading = auditQuery.isPending || debiasQuery.isPending;
  const isError = auditQuery.isError || debiasQuery.isError;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Laporan</h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan audit keadilan model untuk dicetak atau disimpan sebagai
            PDF.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => window.print()}
          disabled={isLoading}
        >
          <Printer className="mr-1.5 size-4" />
          Cetak / Simpan PDF
        </Button>
      </div>

      {isError && (
        <Alert variant="destructive" className="print:hidden">
          <AlertCircle className="size-4" />
          <AlertTitle>Gagal memuat data laporan</AlertTitle>
          <AlertDescription>
            {auditQuery.isError
              ? extractErrorMessage(auditQuery.error)
              : extractErrorMessage(debiasQuery.error)}
          </AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="space-y-4 print:hidden">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      )}

      {!isLoading && auditQuery.data && (
        <article
          id="laporan-cetak"
          className="mx-auto max-w-3xl space-y-6 rounded-xl border border-border bg-card p-6 text-card-foreground print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
        >
          {/* Header Laporan */}
          <header className="space-y-2 text-center">
            <h1 className="text-xl font-bold tracking-tight">
              Laporan Audit Keadilan Algoritma — Mizan
            </h1>
            <p className="text-sm text-muted-foreground">
              Tanggal: {formatDate()} · Model: {modelId} · Dataset: {datasetId}
            </p>
            <p className="text-sm text-muted-foreground">
              Atribut sensitif: {sensitiveAttributes.join(", ") || primaryAttr}
            </p>
          </header>

          <Separator />

          {/* Metrik Sebelum Debias */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold">
              Metrik Keadilan — Sebelum Mitigasi
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-2 pr-4 font-medium">Metrik</th>
                    <th className="pb-2 pr-4 text-right font-medium">Nilai</th>
                    <th className="pb-2 pr-4 font-medium">Status</th>
                    <th className="pb-2 font-medium">Ambang Batas</th>
                  </tr>
                </thead>
                <tbody>
                  {METRICS.map((m) => {
                    const val = auditMetrics![m.key];
                    const status = getStatus(m.key, val);
                    return (
                      <tr key={m.key} className="border-b border-border/50">
                        <td className="py-2 pr-4">{m.label}</td>
                        <td className="py-2 pr-4 text-right tabular-nums font-medium">
                          {val.toFixed(3)}
                        </td>
                        <td className="py-2 pr-4">
                          <StatusBadge status={status} />
                        </td>
                        <td className="py-2 text-xs text-muted-foreground">
                          {formatThreshold(m.key)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Metrik Sesudah Debias */}
          {debiasQuery.data && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold">
                Metrik Keadilan — Sesudah Mitigasi ({debiasQuery.data.method})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left">
                      <th className="pb-2 pr-4 font-medium">Metrik</th>
                      <th className="pb-2 pr-4 text-right font-medium">
                        Sebelum
                      </th>
                      <th className="pb-2 pr-4 text-right font-medium">
                        Sesudah
                      </th>
                      <th className="pb-2 font-medium">Status Sesudah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {METRICS.map((m) => {
                      const before = debiasQuery.data.before[m.key];
                      const after = debiasQuery.data.after[m.key];
                      const status = getStatus(m.key, after);
                      return (
                        <tr key={m.key} className="border-b border-border/50">
                          <td className="py-2 pr-4">{m.label}</td>
                          <td className="py-2 pr-4 text-right tabular-nums">
                            {before.toFixed(3)}
                          </td>
                          <td className="py-2 pr-4 text-right tabular-nums font-medium">
                            {after.toFixed(3)}
                          </td>
                          <td className="py-2">
                            <StatusBadge status={status} />
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="border-b border-border/50">
                      <td className="py-2 pr-4">Akurasi</td>
                      <td className="py-2 pr-4 text-right tabular-nums">
                        {(debiasQuery.data.before.accuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums font-medium">
                        {(debiasQuery.data.after.accuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-2 text-xs text-muted-foreground">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <Separator />

          {/* Putusan Maqashid */}
          <section className="space-y-2">
            <h2 className="text-base font-semibold">
              Putusan Maqashid Syariah
            </h2>
            <p className="text-sm">{maqashidVerdict}</p>
          </section>

          <Separator />

          {/* Catatan Batasan */}
          <section className="space-y-2">
            <h2 className="text-base font-semibold">Catatan & Batasan</h2>
            <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
              <li>
                Laporan ini dihasilkan oleh sistem audit Mizan dan bersifat
                informatif.
              </li>
              <li>
                Ini adalah alat bantu audit, bukan fatwa atau keputusan
                pembiayaan.
              </li>
              <li>
                Dataset yang digunakan bersifat proxy, bukan data bank syariah
                asli.
              </li>
              <li>
                Metrik keadilan memiliki keterbatasan dan tidak mencakup seluruh
                aspek keadilan.
              </li>
              <li>
                Keputusan akhir tetap harus melalui pertimbangan manusia yang
                berwenang.
              </li>
            </ul>
          </section>

          <footer className="pt-2 text-center text-xs text-muted-foreground">
            Dicetak dari platform Mizan · {formatDate()}
          </footer>
        </article>
      )}
    </div>
  );
}
