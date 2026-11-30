import { z } from "zod";

export const MaqashidMetricSchema = z.enum([
  "demographic_parity_difference",
  "equalized_odds_difference",
  "disparate_impact_ratio",
]);

export const MaqashidSourceSchema = z.object({
  type: z.enum(["quran", "hadith", "qaidah", "fatwa"]),
  reference: z.string(),
  text_ar: z.string().optional(),
  text_id: z.string(),
});

export const MaqashidNarrativeSchema = z.object({
  ok: z.string(),
  warning: z.string(),
  danger: z.string(),
});

export const MaqashidRuleSchema = z.object({
  id: z.string(),
  metric: MaqashidMetricSchema,
  principle: z.string(),
  maqasid: z.string(),
  sources: z.array(MaqashidSourceSchema),
  narrative: MaqashidNarrativeSchema,
});

export const MaqashidContentSchema = z.object({
  version: z.number(),
  rules: z.array(MaqashidRuleSchema),
});

export type MaqashidMetric = z.infer<typeof MaqashidMetricSchema>;
export type MaqashidSource = z.infer<typeof MaqashidSourceSchema>;
export type MaqashidRule = z.infer<typeof MaqashidRuleSchema>;
export type MaqashidContent = z.infer<typeof MaqashidContentSchema>;
