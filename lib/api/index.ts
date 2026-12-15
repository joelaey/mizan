import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  MOCK_AUDIT_RESULTS,
  MOCK_DATASETS,
  MOCK_DEBIAS_RESULTS,
  MOCK_TRADEOFF_POINTS,
  MOCK_TRAIN_RESULT,
  MOCK_WHATIF_CHANGED,
  MOCK_WHATIF_UNCHANGED,
} from "@/lib/mock";
import {
  AuditResultSchema,
  DatasetSchema,
  DebiasResultSchema,
  HealthResponseSchema,
  TradeoffPointSchema,
  TrainResultSchema,
  WhatIfResultSchema,
  type AuditResult,
  type Dataset,
  type DebiasResult,
  type HealthResponse,
  type TradeoffPoint,
  type TrainResult,
  type WhatIfResult,
} from "@/lib/schemas";

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

function mockDelay(): Promise<void> {
  const ms = 400 + Math.floor(Math.random() * 400);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface TrainModelPayload {
  datasetId: string;
  algorithm?: "logistic_regression" | "random_forest" | "gradient_boosting";
  targetColumn?: string;
}

export interface RunAuditPayload {
  modelId: string;
  sensitiveAttribute: string;
}

export interface RunDebiasPayload {
  modelId: string;
  sensitiveAttribute: string;
  method: "reweighing" | "exponentiated_gradient";
  eps?: number;
}

export interface GetTradeoffParams {
  modelId: string;
  sensitiveAttribute: string;
}

export interface RunWhatIfPayload {
  modelId: string;
  features: Record<string, string | number | boolean>;
  sensitiveAttribute?: string;
}

export async function getHealth(): Promise<HealthResponse> {
  if (USE_MOCK) {
    return {
      status: "ok",
      service: "Mizan Mock API",
      version: "mock",
      defaultDatasetsLoaded: MOCK_DATASETS.length,
      timestamp: new Date().toISOString(),
    };
  }
  return apiFetch("/api/health", { method: "GET" }, HealthResponseSchema);
}

export async function listDatasets(): Promise<Dataset[]> {
  if (USE_MOCK) {
    await mockDelay();
    return MOCK_DATASETS;
  }
  return apiFetch("/api/datasets", { method: "GET" }, z.array(DatasetSchema));
}

export async function getDataset(datasetId: string): Promise<Dataset> {
  if (USE_MOCK) {
    await mockDelay();
    const found = MOCK_DATASETS.find((d) => d.id === datasetId);
    return found ?? MOCK_DATASETS[0];
  }
  return apiFetch(
    `/api/datasets/${encodeURIComponent(datasetId)}`,
    { method: "GET" },
    DatasetSchema
  );
}

export async function uploadDataset(formData: FormData): Promise<Dataset> {
  if (USE_MOCK) {
    await mockDelay();
    const nameValue = formData.get("name");
    return {
      ...MOCK_DATASETS[0],
      id: `ds-upload-${Date.now()}`,
      name:
        typeof nameValue === "string" && nameValue.trim().length > 0
          ? nameValue.trim()
          : MOCK_DATASETS[0].name,
      createdAt: new Date().toISOString(),
    };
  }
  return apiFetch(
    "/api/datasets/upload",
    { method: "POST", body: formData },
    DatasetSchema
  );
}

export async function trainModel(
  payload: TrainModelPayload
): Promise<TrainResult> {
  if (USE_MOCK) {
    await mockDelay();
    return {
      ...MOCK_TRAIN_RESULT,
      datasetId: payload.datasetId,
      algorithm: payload.algorithm ?? MOCK_TRAIN_RESULT.algorithm,
      trainedAt: new Date().toISOString(),
    };
  }
  return apiFetch(
    "/api/models/train",
    { method: "POST", body: JSON.stringify(payload) },
    TrainResultSchema
  );
}

export async function runAudit(payload: RunAuditPayload): Promise<AuditResult> {
  if (USE_MOCK) {
    await mockDelay();
    const base =
      MOCK_AUDIT_RESULTS[payload.sensitiveAttribute] ??
      MOCK_AUDIT_RESULTS.gender;
    return {
      ...base,
      modelId: payload.modelId,
      sensitiveAttribute: payload.sensitiveAttribute,
      auditedAt: new Date().toISOString(),
    };
  }
  return apiFetch(
    "/api/audit",
    { method: "POST", body: JSON.stringify(payload) },
    AuditResultSchema
  );
}

export async function runDebias(
  payload: RunDebiasPayload
): Promise<DebiasResult> {
  if (USE_MOCK) {
    await mockDelay();
    const base =
      MOCK_DEBIAS_RESULTS[payload.sensitiveAttribute] ??
      MOCK_DEBIAS_RESULTS.gender;
    return {
      ...base,
      modelId: payload.modelId,
      sensitiveAttribute: payload.sensitiveAttribute,
      method: payload.method,
    };
  }
  return apiFetch(
    "/api/debias",
    { method: "POST", body: JSON.stringify(payload) },
    DebiasResultSchema
  );
}

export async function getTradeoff(
  params: GetTradeoffParams
): Promise<TradeoffPoint[]> {
  if (USE_MOCK) {
    await mockDelay();
    return MOCK_TRADEOFF_POINTS;
  }
  const query = new URLSearchParams({
    modelId: params.modelId,
    sensitiveAttribute: params.sensitiveAttribute,
  });
  return apiFetch(
    `/api/debias/tradeoff?${query.toString()}`,
    { method: "GET" },
    z.array(TradeoffPointSchema)
  );
}

export async function runWhatIf(
  payload: RunWhatIfPayload
): Promise<WhatIfResult> {
  if (USE_MOCK) {
    await mockDelay();
    // Pilih skenario mock berdasarkan atribut sensitif
    const isSensitiveChange =
      payload.sensitiveAttribute === "gender" ||
      payload.sensitiveAttribute === undefined;
    const base = isSensitiveChange
      ? MOCK_WHATIF_CHANGED
      : MOCK_WHATIF_UNCHANGED;
    return {
      ...base,
      modelId: payload.modelId,
      changedAttribute: payload.sensitiveAttribute ?? base.changedAttribute,
    };
  }
  return apiFetch(
    "/api/whatif",
    { method: "POST", body: JSON.stringify(payload) },
    WhatIfResultSchema
  );
}
