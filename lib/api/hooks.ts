"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getDataset,
  getHealth,
  getTradeoff,
  listDatasets,
  runAudit,
  runDebias,
  runWhatIf,
  trainModel,
  uploadDataset,
  type GetTradeoffParams,
  type RunAuditPayload,
  type RunDebiasPayload,
  type RunWhatIfPayload,
  type TrainModelPayload,
} from "@/lib/api";

export const apiQueryKeys = {
  health: ["health"] as const,
  datasets: ["datasets"] as const,
  dataset: (datasetId: string) => ["datasets", datasetId] as const,
  tradeoff: (params: GetTradeoffParams) =>
    ["tradeoff", params.modelId, params.sensitiveAttribute] as const,
};

export function useBackendHealth() {
  return useQuery({
    queryKey: apiQueryKeys.health,
    queryFn: getHealth,
    retry: false,
    staleTime: 30_000,
  });
}

export function useDatasets() {
  return useQuery({
    queryKey: apiQueryKeys.datasets,
    queryFn: listDatasets,
  });
}

export function useDataset(datasetId: string | undefined) {
  return useQuery({
    queryKey: apiQueryKeys.dataset(datasetId ?? ""),
    queryFn: () => getDataset(datasetId!),
    enabled: Boolean(datasetId),
  });
}

export function useUploadDataset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => uploadDataset(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: apiQueryKeys.datasets });
    },
  });
}

export function useTrainModel() {
  return useMutation({
    mutationFn: (payload: TrainModelPayload) => trainModel(payload),
  });
}

export function useRunAudit() {
  return useMutation({
    mutationFn: (payload: RunAuditPayload) => runAudit(payload),
  });
}

export function useRunDebias() {
  return useMutation({
    mutationFn: (payload: RunDebiasPayload) => runDebias(payload),
  });
}

export function useTradeoff(params: GetTradeoffParams | undefined) {
  return useQuery({
    queryKey: params
      ? apiQueryKeys.tradeoff(params)
      : ["tradeoff", "idle"] as const,
    queryFn: () => getTradeoff(params!),
    enabled: Boolean(params?.modelId && params?.sensitiveAttribute),
  });
}

export function useRunWhatIf() {
  return useMutation({
    mutationFn: (payload: RunWhatIfPayload) => runWhatIf(payload),
  });
}
