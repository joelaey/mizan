# Mizan

Platform web untuk audit dan mitigasi bias algoritma pada pembiayaan mikro syariah.

## Kontrak API

Base URL dikonfigurasi melalui `NEXT_PUBLIC_API_BASE_URL` (default: `http://localhost:8000`).
Semua respons error non-2xx mengembalikan JSON dengan format `ApiError`.

### Daftar Endpoint

| Fungsi Frontend | Metode & Path | Request | Response |
| --- | --- | --- | --- |
| `listDatasets` | `GET /api/datasets` | - | `Dataset[]` |
| `getDataset` | `GET /api/datasets/{datasetId}` | - | `Dataset` |
| `uploadDataset` | `POST /api/datasets/upload` | `multipart/form-data` (`file`, opsional `name`) | `Dataset` |
| `trainModel` | `POST /api/models/train` | `{ datasetId, algorithm?, targetColumn? }` | `TrainResult` |
| `runAudit` | `POST /api/audit` | `{ modelId, sensitiveAttribute }` | `AuditResult` |
| `runDebias` | `POST /api/debias` | `{ modelId, sensitiveAttribute, method, eps? }` | `DebiasResult` |
| `getTradeoff` | `GET /api/debias/tradeoff?modelId=...&sensitiveAttribute=...` | Query params | `TradeoffPoint[]` |
| `runWhatIf` | `POST /api/whatif` | `{ modelId, features, sensitiveAttribute? }` | `WhatIfResult` |

### Skema Data

1. **Dataset**
   - `id: string`
   - `name: string`
   - `description?: string`
   - `rowCount: number`
   - `columnCount: number`
   - `targetColumn: string`
   - `sensitiveAttributes: string[]`
   - `columns: Array<{ name: string; type: "numeric" | "categorical" | "boolean"; sampleValues?: Array<string | number | boolean> }>`
   - `previewRows?: Array<Record<string, string | number | boolean>>` (maks 10 baris pertama)
   - `createdAt: string` (ISO 8601)

2. **TrainResult**
   - `modelId: string`
   - `datasetId: string`
   - `algorithm: string`
   - `accuracy: number` (0..1)
   - `precision: number` (0..1)
   - `recall: number` (0..1)
   - `f1Score: number` (0..1)
   - `aucRoc: number` (0..1)
   - `trainedAt: string` (ISO 8601)

3. **GroupStat**
   - `group: string`
   - `count: number`
   - `positiveRate: number` (0..1)
   - `truePositiveRate: number` (0..1)
   - `falsePositiveRate: number` (0..1)
   - `precision: number` (0..1)

4. **AuditResult**
   - `auditId: string`
   - `modelId: string`
   - `sensitiveAttribute: string`
   - `metrics: { demographicParityDifference: number; equalizedOddsDifference: number; disparateImpactRatio: number }`
   - `groupStats: GroupStat[]`
   - `summary: string`
   - `auditedAt: string` (ISO 8601)

5. **DebiasResult**
   - `debiasId: string`
   - `modelId: string`
   - `debiasedModelId: string`
   - `sensitiveAttribute: string`
   - `method: string`
   - `before: { accuracy: number; demographicParityDifference: number; equalizedOddsDifference: number; disparateImpactRatio: number }`
   - `after: { accuracy: number; demographicParityDifference: number; equalizedOddsDifference: number; disparateImpactRatio: number }`
   - `groupStatsBefore: GroupStat[]`
   - `groupStatsAfter: GroupStat[]`
   - `summary: string`

6. **TradeoffPoint**
   - `lambda: number`
   - `accuracy: number`
   - `demographicParityDifference: number`
   - `equalizedOddsDifference: number`
   - `disparateImpactRatio: number`
   - `method?: string`
   - `isBaseline?: boolean`

7. **WhatIfResult**
   - `modelId: string`
   - `decision: "approved" | "rejected"`
   - `probability: number` (0..1)
   - `baselineDecision?: "approved" | "rejected"`
   - `baselineProbability?: number` (0..1)
   - `changedAttribute?: string`
   - `changed?: boolean`
   - `topFactors?: Array<{ feature: string; importance: number }>`
   - `explanation: string`

8. **ApiError**
   - `code: string`
   - `message: string`
   - `details?: Record<string, unknown>`
   - `status?: number`
