"use client";

import { useState, type DragEvent } from "react";
import { CheckCircle2, FileSpreadsheet, Upload, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiClientError } from "@/lib/api/client";
import {
  useDataset,
  useDatasets,
  useTrainModel,
  useUploadDataset,
} from "@/lib/api/hooks";
import type { Dataset, TrainResult } from "@/lib/schemas";
import { useSession } from "@/lib/state/session";
import { cn } from "@/lib/utils";

const MAX_CSV_BYTES = 5 * 1024 * 1024;

type ModelAlgorithm =
  | "logistic_regression"
  | "random_forest"
  | "gradient_boosting";

const STEPS = [
  { id: 1, label: "Pilih Dataset" },
  { id: 2, label: "Konfigurasi" },
  { id: 3, label: "Latih" },
] as const;

function extractErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.apiError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Terjadi kesalahan yang tidak diketahui.";
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function DataWorkflow() {
  const session = useSession();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string | null>(
    session.datasetId
  );
  const [targetColumn, setTargetColumn] = useState<string>(
    session.targetColumn ?? ""
  );
  const [sensitiveAttributes, setSensitiveAttributes] = useState<string[]>(
    session.sensitiveAttributes
  );
  const [algorithm, setAlgorithm] = useState<ModelAlgorithm>(
    "logistic_regression"
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [trainResult, setTrainResult] = useState<TrainResult | null>(null);

  const datasetsQuery = useDatasets();
  const datasetDetailQuery = useDataset(selectedDatasetId ?? undefined);
  const uploadMutation = useUploadDataset();
  const trainMutation = useTrainModel();

  const activeDataset: Dataset | undefined =
    datasetDetailQuery.data ??
    datasetsQuery.data?.find((item) => item.id === selectedDatasetId);

  function applyDatasetDefaults(dataset: Dataset) {
    setSelectedDatasetId(dataset.id);
    setTargetColumn(dataset.targetColumn);
    setSensitiveAttributes(dataset.sensitiveAttributes);
    setTrainResult(null);
    session.setSession({
      datasetId: dataset.id,
      targetColumn: dataset.targetColumn,
      sensitiveAttributes: dataset.sensitiveAttributes,
    });
  }

  function handleSelectDataset(dataset: Dataset) {
    setUploadError(null);
    applyDatasetDefaults(dataset);
    setStep(2);
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploadError(null);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setUploadError("Format berkas harus berupa CSV (.csv).");
      return;
    }

    if (file.size > MAX_CSV_BYTES) {
      setUploadError("Ukuran berkas maksimal 5 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("name", file.name.replace(/\.csv$/i, ""));

    try {
      const uploaded = await uploadMutation.mutateAsync(formData);
      applyDatasetDefaults(uploaded);
      setStep(2);
    } catch (error) {
      setUploadError(extractErrorMessage(error));
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleFileUpload(file);
  }

  function toggleSensitiveAttribute(colName: string) {
    setSensitiveAttributes((prev) => {
      const exists = prev.includes(colName);
      const next = exists
        ? prev.filter((item) => item !== colName)
        : [...prev, colName];
      session.setSession({ sensitiveAttributes: next });
      return next;
    });
  }

  function handleTargetChange(value: string | null) {
    if (!value) return;
    setTargetColumn(value);
    session.setSession({ targetColumn: value });
  }

  async function handleTrain() {
    if (!selectedDatasetId || !targetColumn || sensitiveAttributes.length === 0) {
      return;
    }

    const result = await trainMutation.mutateAsync({
      datasetId: selectedDatasetId,
      algorithm,
      targetColumn,
    });

    setTrainResult(result);
    session.setSession({
      datasetId: selectedDatasetId,
      modelId: result.modelId,
      originalModelId: result.modelId,
      debiasId: null,
      lastDebias: null,
      targetColumn,
      sensitiveAttributes,
    });
  }

  const canTrain =
    Boolean(selectedDatasetId) &&
    Boolean(targetColumn) &&
    sensitiveAttributes.length > 0 &&
    !trainMutation.isPending;

  const previewRows = activeDataset?.previewRows?.slice(0, 10) ?? [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Data & Model</h1>
        <p className="text-sm text-muted-foreground">
          Pilih atau unggah dataset, tentukan target dan atribut sensitif, lalu
          latih model pembiayaan mikro.
        </p>
      </div>

      {/* Stepper sederhana */}
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isAccessible =
            item.id === 1 || (item.id >= 2 && Boolean(selectedDatasetId));

          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={!isAccessible}
                onClick={() => isAccessible && setStep(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                  isCurrent
                    ? "border-primary bg-accent text-accent-foreground font-medium"
                    : "border-border bg-card text-card-foreground hover:bg-muted/60",
                  !isAccessible && "cursor-not-allowed opacity-50"
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {item.id}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Langkah 1: Pilih atau Unggah Dataset */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-lg font-medium">1. Pilih Dataset</h2>

            {datasetsQuery.isError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Gagal memuat daftar dataset</AlertTitle>
                <AlertDescription>
                  {extractErrorMessage(datasetsQuery.error)}
                </AlertDescription>
              </Alert>
            )}

            {datasetsQuery.isPending && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-36 w-full rounded-xl" />
                <Skeleton className="h-36 w-full rounded-xl" />
              </div>
            )}

            {!datasetsQuery.isPending &&
              !datasetsQuery.isError &&
              datasetsQuery.data?.length === 0 && (
                <Alert>
                  <FileSpreadsheet className="size-4" />
                  <AlertTitle>Belum ada dataset</AlertTitle>
                  <AlertDescription>
                    Unggah berkas CSV di bawah ini untuk memulai proses audit.
                  </AlertDescription>
                </Alert>
              )}

            {datasetsQuery.data && datasetsQuery.data.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {datasetsQuery.data.map((dataset) => {
                  const isSelected = dataset.id === selectedDatasetId;
                  return (
                    <Card
                      key={dataset.id}
                      className={cn(
                        "transition-colors",
                        isSelected && "border-primary ring-1 ring-primary/40"
                      )}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base">
                            {dataset.name}
                          </CardTitle>
                          {isSelected && (
                            <Badge variant="secondary">Terpilih</Badge>
                          )}
                        </div>
                        {dataset.description && (
                          <CardDescription>{dataset.description}</CardDescription>
                        )}
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          <span>{dataset.rowCount} baris</span>
                          <span>•</span>
                          <span>{dataset.columnCount} kolom</span>
                          <span>•</span>
                          <span>Target: {dataset.targetColumn}</span>
                        </div>
                        <Button
                          type="button"
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          onClick={() => handleSelectDataset(dataset)}
                        >
                          {isSelected ? "Lanjut Konfigurasi" : "Pilih Dataset"}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Dataset contoh bersifat proxy, bukan data bank syariah asli.
            </p>
          </div>

          <Separator />

          <div className="space-y-3">
            <h3 className="text-base font-medium">Atau Unggah Berkas CSV</h3>

            {uploadError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Unggah gagal</AlertTitle>
                <AlertDescription>{uploadError}</AlertDescription>
              </Alert>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center transition-colors",
                isDragging
                  ? "border-primary bg-accent/50"
                  : "border-border bg-card"
              )}
            >
              <Upload className="size-6 text-muted-foreground" />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  Seret dan lepas berkas CSV di sini
                </p>
                <p className="text-xs text-muted-foreground">
                  Ekstensi .csv, ukuran maksimal 5 MB
                </p>
              </div>
              <div className="w-full max-w-xs">
                <Label htmlFor="csv-upload" className="sr-only">
                  Pilih berkas CSV
                </Label>
                <Input
                  id="csv-upload"
                  type="file"
                  accept=".csv,text/csv"
                  disabled={uploadMutation.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleFileUpload(file);
                    e.target.value = "";
                  }}
                />
              </div>
              {uploadMutation.isPending && (
                <p className="text-xs text-muted-foreground">
                  Mengunggah dataset...
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Langkah 2: Konfigurasi */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium">2. Konfigurasi Dataset</h2>
              <p className="text-sm text-muted-foreground">
                Dataset aktif: {activeDataset?.name ?? selectedDatasetId}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep(1)}
            >
              Ganti Dataset
            </Button>
          </div>

          {datasetDetailQuery.isPending && !activeDataset ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : activeDataset ? (
            <>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Daftar Kolom & Tipe Data
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {activeDataset.columns.map((col) => (
                    <Badge key={col.name} variant="outline" className="gap-1.5">
                      <span>{col.name}</span>
                      <span className="text-muted-foreground">
                        ({col.type})
                      </span>
                    </Badge>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Pratinjau 10 Baris Pertama
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {previewRows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Pratinjau baris belum tersedia untuk dataset ini.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            {activeDataset.columns.map((col) => (
                              <TableHead key={col.name}>{col.name}</TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {previewRows.map((row, idx) => (
                            <TableRow key={idx}>
                              {activeDataset.columns.map((col) => {
                                const val = row[col.name];
                                return (
                                  <TableCell key={col.name}>
                                    {typeof val === "boolean"
                                      ? val
                                        ? "Ya"
                                        : "Tidak"
                                      : String(val ?? "-")}
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    Parameter Pelatihan Model
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="target-column">Kolom Target</Label>
                    <Select
                      value={targetColumn}
                      onValueChange={handleTargetChange}
                    >
                      <SelectTrigger id="target-column" className="w-full">
                        <SelectValue placeholder="Pilih kolom target" />
                      </SelectTrigger>
                      <SelectContent>
                        {activeDataset.columns.map((col) => (
                          <SelectItem key={col.name} value={col.name}>
                            {col.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="model-algorithm">Jenis Model</Label>
                    <Select
                      value={algorithm}
                      onValueChange={(val) => {
                        if (
                          val === "logistic_regression" ||
                          val === "random_forest" ||
                          val === "gradient_boosting"
                        ) {
                          setAlgorithm(val);
                        }
                      }}
                    >
                      <SelectTrigger id="model-algorithm" className="w-full">
                        <SelectValue placeholder="Pilih jenis model" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="logistic_regression">
                          Regresi Logistik (logistic_regression)
                        </SelectItem>
                        <SelectItem value="random_forest">
                          Random Forest (random_forest)
                        </SelectItem>
                        <SelectItem value="gradient_boosting">
                          Gradient Boosting (gradient_boosting)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label>Atribut Sensitif (pilih minimal satu)</Label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                      {activeDataset.columns
                        .filter((col) => col.name !== targetColumn)
                        .map((col) => {
                          const checked = sensitiveAttributes.includes(col.name);
                          return (
                            <label
                              key={col.name}
                              className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleSensitiveAttribute(col.name)
                                }
                                className="size-4 accent-primary"
                              />
                              <span className="truncate">{col.name}</span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button type="button" onClick={() => setStep(3)}>
                  Lanjut ke Pelatihan
                </Button>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Langkah 3: Latih Model */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium">3. Latih Model</h2>
              <p className="text-sm text-muted-foreground">
                Jalankan pelatihan model berdasarkan konfigurasi yang dipilih.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep(2)}
            >
              Ubah Konfigurasi
            </Button>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Ringkasan Konfigurasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-2">
                <span className="text-muted-foreground">Dataset:</span>
                <span className="font-medium">
                  {activeDataset?.name ?? selectedDatasetId}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-muted-foreground">Target:</span>
                <span className="font-medium">{targetColumn || "-"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-muted-foreground">Atribut Sensitif:</span>
                <span className="font-medium">
                  {sensitiveAttributes.length > 0
                    ? sensitiveAttributes.join(", ")
                    : "Belum dipilih"}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-muted-foreground">Jenis Model:</span>
                <span className="font-medium">{algorithm}</span>
              </div>

              <div className="pt-3">
                <Button
                  type="button"
                  disabled={!canTrain}
                  onClick={() => void handleTrain()}
                >
                  {trainMutation.isPending ? "Melatih Model..." : "Latih Model"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {trainMutation.isError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Pelatihan model gagal</AlertTitle>
              <AlertDescription>
                {extractErrorMessage(trainMutation.error)}
              </AlertDescription>
            </Alert>
          )}

          {trainMutation.isPending && (
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-48" />
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </CardContent>
            </Card>
          )}

          {trainResult && !trainMutation.isPending && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-5 text-primary" />
                  <CardTitle className="text-base">
                    Hasil Pelatihan Model
                  </CardTitle>
                </div>
                <CardDescription>
                  ID Model: {trainResult.modelId} ({trainResult.algorithm})
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Accuracy</p>
                  <p className="text-xl font-semibold">
                    {formatPercent(trainResult.accuracy)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Precision</p>
                  <p className="text-xl font-semibold">
                    {formatPercent(trainResult.precision)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Recall</p>
                  <p className="text-xl font-semibold">
                    {formatPercent(trainResult.recall)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">F1 Score</p>
                  <p className="text-xl font-semibold">
                    {formatPercent(trainResult.f1Score)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">AUC-ROC</p>
                  <p className="text-xl font-semibold">
                    {formatPercent(trainResult.aucRoc)}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
