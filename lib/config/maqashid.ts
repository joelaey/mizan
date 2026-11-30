import maqashidData from "@/content/maqashid.json";
import maqashidSampleData from "@/content/maqashid.sample.json";
import {
  MaqashidContentSchema,
  type MaqashidContent,
} from "@/lib/schemas/maqashid";

// Ubah ke true saat pengembangan untuk menguji tampilan dengan content/maqashid.sample.json
export const USE_SAMPLE_MAQASHID = false;

export function getMaqashidContent(): MaqashidContent {
  const raw = USE_SAMPLE_MAQASHID ? maqashidSampleData : maqashidData;
  const parsed = MaqashidContentSchema.safeParse(raw);
  if (!parsed.success) {
    return { version: 0, rules: [] };
  }
  return parsed.data;
}
