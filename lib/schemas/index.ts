import { z } from "zod";

export const DatasetRowValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
]);

export const DatasetColumnSchema = z.object({
  name: z.string(),
  type: z.enum(["numeric", "categorical", "boolean"]),
  sampleValues: z.array(DatasetRowValueSchema).optional(),
});

export const DatasetSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  rowCount: z.number().int().nonnegative(),
  columnCount: z.number().int().nonnegative(),
  targetColumn: z.string(),
  sensitiveAttributes: z.array(z.string()),
  columns: z.array(DatasetColumnSchema),
  previewRows: z.array(z.record(z.string(), DatasetRowValueSchema)).optional(),
  createdAt: z.string(),
});

export const TrainResultSchema = z.object({
  modelId: z.string(),
  datasetId: z.string(),
  algorithm: z.string(),
  accuracy: z.number().min(0).max(1),
  precision: z.number().min(0).max(1),
  recall: z.number().min(0).max(1),
  f1Score: z.number().min(0).max(1),
  aucRoc: z.number().min(0).max(1),
  trainedAt: z.string(),
});

export const GroupStatSchema = z.object({
  group: z.string(),
  count: z.number().int().nonnegative(),
  positiveRate: z.number().min(0).max(1),
  truePositiveRate: z.number().min(0).max(1),
  falsePositiveRate: z.number().min(0).max(1),
  precision: z.number().min(0).max(1),
});

export const FairnessMetricsSchema = z.object({
  demographicParityDifference: z.number(),
  equalizedOddsDifference: z.number(),
  disparateImpactRatio: z.number(),
});

export const AuditResultSchema = z.object({
  auditId: z.string(),
  modelId: z.string(),
  sensitiveAttribute: z.string(),
  metrics: FairnessMetricsSchema,
  groupStats: z.array(GroupStatSchema),
  summary: z.string(),
  auditedAt: z.string(),
});

export const DebiasSnapshotSchema = FairnessMetricsSchema.extend({
  accuracy: z.number().min(0).max(1),
});

export const DebiasResultSchema = z.object({
  debiasId: z.string(),
  modelId: z.string(),
  debiasedModelId: z.string(),
  sensitiveAttribute: z.string(),
  method: z.string(),
  before: DebiasSnapshotSchema,
  after: DebiasSnapshotSchema,
  groupStatsBefore: z.array(GroupStatSchema),
  groupStatsAfter: z.array(GroupStatSchema),
  summary: z.string(),
});

export const TradeoffPointSchema = z.object({
  lambda: z.number(),
  accuracy: z.number().min(0).max(1),
  demographicParityDifference: z.number(),
  equalizedOddsDifference: z.number(),
  disparateImpactRatio: z.number(),
  method: z.string().optional(),
  isBaseline: z.boolean().optional(),
});

export const TopFactorSchema = z.object({
  feature: z.string(),
  importance: z.number(),
});

export const WhatIfResultSchema = z.object({
  modelId: z.string(),
  decision: z.enum(["approved", "rejected"]),
  probability: z.number().min(0).max(1),
  baselineDecision: z.enum(["approved", "rejected"]).optional(),
  baselineProbability: z.number().min(0).max(1).optional(),
  changedAttribute: z.string().optional(),
  changed: z.boolean().optional(),
  topFactors: z.array(TopFactorSchema).optional(),
  explanation: z.string(),
});

export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
  status: z.number().int().optional(),
});

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
  version: z.string(),
  defaultDatasetsLoaded: z.number().int().nonnegative(),
  timestamp: z.string(),
});

export type DatasetColumn = z.infer<typeof DatasetColumnSchema>;
export type Dataset = z.infer<typeof DatasetSchema>;
export type TrainResult = z.infer<typeof TrainResultSchema>;
export type GroupStat = z.infer<typeof GroupStatSchema>;
export type FairnessMetrics = z.infer<typeof FairnessMetricsSchema>;
export type AuditResult = z.infer<typeof AuditResultSchema>;
export type DebiasSnapshot = z.infer<typeof DebiasSnapshotSchema>;
export type DebiasResult = z.infer<typeof DebiasResultSchema>;
export type TradeoffPoint = z.infer<typeof TradeoffPointSchema>;
export type TopFactor = z.infer<typeof TopFactorSchema>;
export type WhatIfResult = z.infer<typeof WhatIfResultSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
