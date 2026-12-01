import { DEFAULT_YM } from "@/lib/data";
import type { Dataset } from "@/lib/seed/generate";
export type SP = Promise<{ ym?: string; mode?: string; campus?: string }>;
export async function parseSp(sp: SP, ds: Dataset) {
  const p = await sp;
  const ym = p.ym && ds.actualMonths.includes(p.ym) ? p.ym : DEFAULT_YM;
  return { ym, ytd: p.mode === "ytd", campus: p.campus };
}
