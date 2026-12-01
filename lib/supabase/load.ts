import type { SupabaseClient } from "@supabase/supabase-js";
import { BudgetRow, CampusDef, Dataset, EnrRow, PlRow, ProgRow, generate } from "@/lib/seed/generate";

/** Supabase 테이블에서 Dataset을 복원한다 (RLS: 로그인한 사용자만 읽기). */
async function fetchAll<T>(sb: SupabaseClient, table: string, order: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").order(order).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...(data as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function loadFromSupabase(sb: SupabaseClient): Promise<Dataset> {
  const [camp, plRaw, budRaw, enrRaw, progRaw] = await Promise.all([
    fetchAll<Record<string, string | number>>(sb, "dim_campus", "campus_id"),
    fetchAll<{ campus_id: string; ym: string; account_code: string; amount: number }>(sb, "fact_pl", "ym"),
    fetchAll<{ campus_id: string; ym: string; account_code: string; amount: number }>(sb, "fact_budget", "ym"),
    fetchAll<{ campus_id: string; ym: string; students_end: number; new_students: number; withdrawals: number }>(sb, "fact_enrollment", "ym"),
    fetchAll<{ campus_id: string; ym: string; program_id: string; seats: number; revenue: number }>(sb, "fact_program_revenue", "ym"),
  ]);
  if (!camp.length) throw new Error("DB가 비어 있습니다. `npm run seed`로 데이터를 적재하세요.");
  const campuses: CampusDef[] = camp.map((c) => ({
    id: String(c.campus_id), name: String(c.campus_name), region: String(c.region), weight: Number(c.size_weight),
    gangnam: false, open: String(c.open_date), isNew: String(c.open_date) >= "2026-01-01", g: 0, f: 1, instDev: 0, baseWd: 0,
  }));
  const plMap = new Map<string, PlRow>();
  for (const r of plRaw) {
    const k = `${r.campus_id}|${r.ym}`;
    let row = plMap.get(k);
    if (!row) { row = { campusId: r.campus_id, ym: r.ym, revenue: 0, tuition: 0, material: 0, other: 0, instructor: 0, staff: 0, rent: 0, depr: 0, materialCost: 0, ad: 0, fee: 0, otherCost: 0, direct: 0, alloc: 0 }; plMap.set(k, row); }
    const a = Number(r.amount);
    switch (r.account_code) {
      case "REV_TUITION": row.tuition = a; row.revenue += a; break;
      case "REV_MATERIAL": row.material = a; row.revenue += a; break;
      case "REV_OTHER": row.other = a; row.revenue += a; break;
      case "COST_INSTRUCTOR": row.instructor = a; row.direct += a; break;
      case "COST_STAFF": row.staff = a; row.direct += a; break;
      case "COST_RENT": row.rent = a; row.direct += a; break;
      case "COST_DEPR": row.depr = a; row.direct += a; break;
      case "COST_MATERIAL": row.materialCost = a; row.direct += a; break;
      case "COST_AD": row.ad = a; row.direct += a; break;
      case "COST_FEE": row.fee = a; row.direct += a; break;
      case "COST_OTHER": row.otherCost = a; row.direct += a; break;
      case "ALLOC_HQ": row.alloc = a; break;
    }
  }
  const budMap = new Map<string, BudgetRow>();
  for (const r of budRaw) {
    const k = `${r.campus_id}|${r.ym}`;
    let row = budMap.get(k);
    if (!row) { row = { campusId: r.campus_id, ym: r.ym, revenue: 0, direct: 0, alloc: 0 }; budMap.set(k, row); }
    const a = Number(r.amount);
    if (r.account_code.startsWith("REV_")) row.revenue += a;
    else if (r.account_code === "ALLOC_HQ") row.alloc += a;
    else row.direct += a;
  }
  const enr: EnrRow[] = enrRaw.map((r) => ({ campusId: r.campus_id, ym: r.ym, end: r.students_end, newStudents: r.new_students, withdrawals: r.withdrawals }));
  const prog: ProgRow[] = progRaw.map((r) => ({ campusId: r.campus_id, ym: r.ym, programId: r.program_id, seats: r.seats, revenue: Number(r.revenue) }));
  const pl = [...plMap.values()];
  const months = [...new Set([...enr.map((e) => e.ym), ...Array.from(budMap.keys()).map((k) => k.split("|")[1])])].sort();
  const actual = [...new Set(pl.map((p) => p.ym))].sort();
  const ref = generate(); // 검증용 브랜드 목표값(고정 앵커)만 사용
  return {
    campuses, months, actualMonths: actual, budgetMonths: months.filter((m) => m >= "2025-01"),
    pl, budget: [...budMap.values()], enr, prog,
    brandRevenueTarget: ref.brandRevenueTarget, brandStudentsPath: ref.brandStudentsPath,
  };
}
