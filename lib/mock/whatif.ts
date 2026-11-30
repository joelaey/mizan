// MOCK DATA - bukan hasil evaluasi nyata

import type { WhatIfResult } from "@/lib/schemas";

// Skenario 1: keputusan berubah saat atribut sensitif diubah (indikasi bias)
export const MOCK_WHATIF_CHANGED: WhatIfResult = {
  modelId: "mdl-logreg-01",
  decision: "approved",
  probability: 0.74,
  baselineDecision: "rejected",
  baselineProbability: 0.42,
  changedAttribute: "gender",
  changed: true,
  topFactors: [
    { feature: "pendapatan_bulanan", importance: 0.32 },
    { feature: "lama_usaha_bulan", importance: 0.24 },
    { feature: "gender", importance: 0.18 },
    { feature: "riwayat_angsuran_lancar", importance: 0.14 },
    { feature: "jumlah_pengajuan", importance: 0.08 },
  ],
  explanation:
    "Simulasi menunjukkan keputusan berubah dari Ditolak menjadi Disetujui hanya karena perubahan atribut sensitif. Ini mengindikasikan potensi bias pada model.",
};

// Skenario 2: keputusan tidak berubah saat atribut sensitif diubah (tidak ada indikasi bias)
export const MOCK_WHATIF_UNCHANGED: WhatIfResult = {
  modelId: "mdl-logreg-01",
  decision: "approved",
  probability: 0.78,
  baselineDecision: "approved",
  baselineProbability: 0.74,
  changedAttribute: "wilayah",
  changed: false,
  topFactors: [
    { feature: "pendapatan_bulanan", importance: 0.35 },
    { feature: "lama_usaha_bulan", importance: 0.26 },
    { feature: "riwayat_angsuran_lancar", importance: 0.19 },
    { feature: "jumlah_pengajuan", importance: 0.11 },
    { feature: "wilayah", importance: 0.05 },
  ],
  explanation:
    "Simulasi menunjukkan keputusan tetap Disetujui meskipun atribut sensitif diubah. Model tidak menunjukkan indikasi bias untuk skenario ini.",
};
