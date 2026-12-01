import { DEFAULT_YM } from "@/lib/data";
import type { Dataset } from "@/lib/seed/generate";
export type SP = Promise<{ ym?: string; mode?: string; campus?: string }>;
export async function parseSp(sp: SP, ds: Dataset) {
  const p = await sp;
  const ym = p.ym && ds.actualMonths.includes(p.ym) ? p.ym : DEFAULT_YM;
  return { ym, ytd: p.mode === "ytd", campus: p.campus };
}
export const achColor = (v: number | null) => (v == null ? "text-slate-700" : v >= 1 ? "text-green-700" : v >= 0.95 ? "text-yellow-700" : "text-red-600");
export const sevStyle = { 심각: "bg-red-100 text-red-700", 경고: "bg-amber-100 text-amber-800", 정보: "bg-slate-100 text-slate-600" } as const;
