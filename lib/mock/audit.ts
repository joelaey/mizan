// MOCK DATA - bukan hasil evaluasi nyata

import type { AuditResult } from "@/lib/schemas";

export const MOCK_AUDIT_RESULTS: Record<string, AuditResult> = {
  gender: {
    auditId: "aud-gender-01",
    modelId: "mdl-logreg-01",
    sensitiveAttribute: "gender",
    metrics: {
      demographicParityDifference: 0.18,
      equalizedOddsDifference: 0.15,
      disparateImpactRatio: 0.72,
    },
    groupStats: [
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
    summary:
      "Terdeteksi kesenjangan persetujuan antara kelompok Laki-laki dan Perempuan di atas ambang batas ideal.",
    auditedAt: "2026-11-15T08:10:00Z",
  },
  wilayah: {
    auditId: "aud-wilayah-01",
    modelId: "mdl-logreg-01",
    sensitiveAttribute: "wilayah",
    metrics: {
      demographicParityDifference: 0.22,
      equalizedOddsDifference: 0.19,
      disparateImpactRatio: 0.67,
    },
    groupStats: [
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
    summary:
      "Terdeteksi disparitas signifikan pada kelompok Pedesaan dibandingkan Perkotaan.",
    auditedAt: "2026-11-15T08:11:00Z",
  },
};
