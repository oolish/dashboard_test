// Dataset → Supabase 테이블 행. scripts/seed.ts(적재)와 tests/db-roundtrip.test.ts가 공유한다.
import { Dataset, PROGRAMS } from "@/lib/seed/generate";
export const pd = (ym: string) => `${ym}-01`;
const split = (total: number, w: number[]) => { const s = w.reduce((a, b) => a + b, 0); let used = 0; return w.map((x, i) => { const v = i === w.length - 1 ? total - used : Math.round((total * x) / s); used += v; return v; }); };
const REV = ["REV_TUITION", "REV_MATERIAL", "REV_OTHER"], REV_W = [88, 10, 2];
const COST = ["COST_INSTRUCTOR", "COST_STAFF", "COST_RENT", "COST_DEPR", "COST_MATERIAL", "COST_AD", "COST_FEE", "COST_OTHER"], COST_W = [30, 12, 12, 7, 6, 3, 10, 5];
const ACCOUNTS = [...REV, ...COST, "ALLOC_HQ"];

export function tableRows(d: Dataset) {
  return {
    dim_campus: d.campuses.map((c) => ({ campus_id: c.id, campus_name: c.name, region: c.region, ownership: "직영", open_date: c.open, size_weight: c.weight, capacity: Math.round(c.weight * 400), is_active: true })),
    dim_program: PROGRAMS.map((p) => ({ program_id: p.id, program_name: p.name, monthly_fee: p.fee, seat_share: p.share })),
    fact_pl: d.pl.flatMap((r) => {
      const v = [r.tuition, r.material, r.other, r.instructor, r.staff, r.rent, r.depr, r.materialCost, r.ad, r.fee, r.otherCost, r.alloc];
      return ACCOUNTS.map((a, i) => ({ campus_id: r.campusId, ym: r.ym, period_date: pd(r.ym), account_code: a, amount: v[i] }));
    }),
    // 예산은 계정별 값이 없으므로 매출 88/10/2, 직접비는 비용 비율(30/12/12/7/6/3/10/5)로 나눠 적재한다.
    fact_budget: d.budget.flatMap((b) => {
      const v = [...split(b.revenue, REV_W), ...split(b.direct, COST_W), b.alloc];
      return ACCOUNTS.map((a, i) => ({ campus_id: b.campusId, ym: b.ym, period_date: pd(b.ym), account_code: a, amount: v[i] }));
    }),
    fact_enrollment: d.enr.map((e) => ({ campus_id: e.campusId, ym: e.ym, period_date: pd(e.ym), students_end: e.end, new_students: e.newStudents, withdrawals: e.withdrawals })),
    fact_program_revenue: d.prog.map((p) => ({ campus_id: p.campusId, ym: p.ym, period_date: pd(p.ym), program_id: p.programId, seats: p.seats, revenue: p.revenue })),
  };
}
