import { describe, expect, it } from "vitest";
import { generate } from "@/lib/seed/generate";
import { aggKpi, allCampusIds, brandKpi, combineKpi } from "@/lib/kpi";
import { verifyNumbers } from "@/lib/report/verify";
const ds = generate();
describe("KPI", () => {
  it("YTD 달성률은 실적 합 ÷ 예산 합", () => {
    const ytd = brandKpi(ds, "2026-03", true)!;
    const sum = (f: (m: string) => number) => ["2026-01", "2026-02", "2026-03"].reduce((s, m) => s + f(m), 0);
    const rev = sum((m) => brandKpi(ds, m, false)!.revenue), bud = sum((m) => brandKpi(ds, m, false)!.revenueBudget!);
    expect(ytd.achievement).toBeCloseTo(rev / bud, 10);
  });
  it("퇴원율 = 퇴원 ÷ 전월말", () => {
    const k = aggKpi(ds, allCampusIds(ds), ["2026-05"])!;
    expect(k.withdrawalRate).toBeCloseTo(k.withdrawals / k.studentsPrev!, 10);
  });
  it("존재하지 않는 기간은 null", () => { expect(aggKpi(ds, ["WIRYE"], ["2026-01"])).toBeNull(); });
  it("combineKpi는 캠퍼스 합 = 브랜드", () => {
    const ids = allCampusIds(ds);
    const brand = aggKpi(ds, ids, ["2026-10"])!;
    const parts = ids.map((id) => aggKpi(ds, [id], ["2026-10"])).filter((x): x is NonNullable<typeof x> => !!x);
    const c = combineKpi(parts)!;
    expect(c.revenue).toBeCloseTo(brand.revenue, 0);
    expect(c.revenueVariance).toBeCloseTo(brand.revenueVariance!, 0);
    expect(c.achievement).toBeCloseTo(brand.achievement!, 8);
    expect(c.contributionMargin).toBeCloseTo(brand.contributionMargin!, 8);
    expect(c.opMargin).toBeCloseTo(brand.opMargin!, 8);
    expect(c.netStudents).toBe(brand.netStudents);
    expect(c.capacity).toBe(brand.capacity);
    expect(c.utilization).toBeCloseTo(brand.utilization!, 8);
    expect(c.withdrawalRate).toBeCloseTo(brand.withdrawalRate!, 8);
  });
});
describe("AI 숫자 검증", () => {
  const input = { brand: { revenue_eok: 52.1, students_end: 8010 } };
  it("입력에 있는 숫자는 통과", () => { expect(verifyNumbers("## 매출·이익\n- 매출 52.1억, 재원생 8,010명 (2026-10, 10월)", input).ok).toBe(true); });
  it("입력에 없는 숫자는 실패", () => { expect(verifyNumbers("- 매출 53.2억", input)).toMatchObject({ ok: false, bad: [53.2] }); });
  it("제목의 (3줄)은 무시", () => { expect(verifyNumbers("## 핵심 요약 (3줄)\n- 52.1억", input).ok).toBe(true); });
});
