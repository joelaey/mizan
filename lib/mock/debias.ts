// MOCK DATA - bukan hasil evaluasi nyata

import type { DebiasResult, TradeoffPoint } from "@/lib/schemas";

export const MOCK_DEBIAS_RESULTS: Record<string, DebiasResult> = {
  gender: {
    debiasId: "deb-gender-01",
    modelId: "mdl-logreg-01",
    debiasedModelId: "mdl-logreg-01-debiased-gender",
    sensitiveAttribute: "gender",
    method: "reweighing",
    before: {
      accuracy: 0.84,
      demographicParityDifference: 0.18,
      equalizedOddsDifference: 0.15,
      disparateImpactRatio: 0.72,
    },
    after: {
      accuracy: 0.81,
      demographicParityDifference: 0.06,
      equalizedOddsDifference: 0.05,
      disparateImpactRatio: 0.91,
    },
    groupStatsBefore: [
      {
        group: "Laki-laki",
        count: 640,
        positiveRate: 0.64,
        truePositiveRate: 0.83,
        falsePositiveRate: 0.21,
        precision: 0.84,
      },
      {
        group: "Perempuan",
        count: 560,
        positiveRate: 0.46,
        truePositiveRate: 0.68,
        falsePositiveRate: 0.13,
        precision: 0.79,
      },
    ],
    groupStatsAfter: [
      {
        group: "Laki-laki",
        count: 640,
        positiveRate: 0.59,
        truePositiveRate: 0.8,
        falsePositiveRate: 0.17,
        precision: 0.82,
      },
      {
        group: "Perempuan",
        count: 560,
        positiveRate: 0.53,
        truePositiveRate: 0.75,
        falsePositiveRate: 0.16,
        precision: 0.8,
      },
    ],
    summary:
      "Mitigasi menurunkan kesenjangan persetujuan antar-gender ke rentang aman dengan penurunan akurasi minimal.",
  },
  wilayah: {
    debiasId: "deb-wilayah-01",
    modelId: "mdl-logreg-01",
    debiasedModelId: "mdl-logreg-01-debiased-wilayah",
    sensitiveAttribute: "wilayah",
    method: "threshold_optimizer",
    before: {
      accuracy: 0.84,
      demographicParityDifference: 0.22,
      equalizedOddsDifference: 0.19,
      disparateImpactRatio: 0.67,
    },
    after: {
      accuracy: 0.8,
      demographicParityDifference: 0.08,
      equalizedOddsDifference: 0.07,
      disparateImpactRatio: 0.87,
    },
    groupStatsBefore: [
      {
        group: "Perkotaan",
        count: 700,
        positiveRate: 0.66,
        truePositiveRate: 0.85,
        falsePositiveRate: 0.22,
        precision: 0.85,
      },
      {
        group: "Pedesaan",
        count: 500,
        positiveRate: 0.44,
        truePositiveRate: 0.66,
        falsePositiveRate: 0.14,
        precision: 0.78,
      },
    ],
    groupStatsAfter: [
      {
        group: "Perkotaan",
        count: 700,
        positiveRate: 0.6,
        truePositiveRate: 0.79,
        falsePositiveRate: 0.18,
        precision: 0.82,
      },
      {
        group: "Pedesaan",
        count: 500,
        positiveRate: 0.52,
        truePositiveRate: 0.72,
        falsePositiveRate: 0.16,
        precision: 0.79,
      },
    ],
    summary:
      "Penyesuaian ambang batas meningkatkan rasio penerimaan wilayah Pedesaan secara signifikan.",
  },
};

export const MOCK_TRADEOFF_POINTS: TradeoffPoint[] = [
  {
    lambda: 0.0,
    accuracy: 0.84,
    demographicParityDifference: 0.18,
    equalizedOddsDifference: 0.15,
    disparateImpactRatio: 0.72,
    method: "sebelum debias",
    isBaseline: true,
  },
  {
    lambda: 0.4,
    accuracy: 0.825,
    demographicParityDifference: 0.09,
    equalizedOddsDifference: 0.08,
    disparateImpactRatio: 0.86,
    method: "reweighing",
  },
  {
    lambda: 0.6,
    accuracy: 0.815,
    demographicParityDifference: 0.07,
    equalizedOddsDifference: 0.06,
    disparateImpactRatio: 0.89,
    method: "reweighing",
  },
  {
    lambda: 0.5,
    accuracy: 0.82,
    demographicParityDifference: 0.06,
    equalizedOddsDifference: 0.05,
    disparateImpactRatio: 0.91,
    method: "exponentiated_gradient",
  },
  {
    lambda: 0.8,
    accuracy: 0.795,
    demographicParityDifference: 0.04,
    equalizedOddsDifference: 0.04,
    disparateImpactRatio: 0.94,
    method: "exponentiated_gradient",
  },
];
