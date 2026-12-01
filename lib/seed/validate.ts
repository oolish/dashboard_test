// docs/DATA_SPEC.md §7 검증. seed 스크립트와 테스트, 검증 탭이 공유한다.
import { Dataset, QUARTER_REV_EOK, EOK, STUDENT_ANCHORS } from "@/lib/seed/generate";
import { aggKpi, brandKpi, indexOf, prevYm } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";

export interface Check { group: "정합성" | "독립 검증" | "시나리오" | "오탐"; name: string; pass: boolean; detail: string }
const ok = (group: Check["group"], name: string, pass: boolean, detail: string): Check => ({ group, name, pass, detail });

export function validate(ds: Dataset): Check[] {
  const ix = indexOf(ds);
  const out: Check[] = [];
  const sumRev = (months: string[]) => months.reduce((s, ym) => s + (aggKpi(ds, ds.campuses.map((c) => c.id), [ym])?.revenue ?? 0), 0);

  // 7.1 정합성
  for (const q of Object.keys(QUARTER_REV_EOK).filter((q) => q !== "2026Q4")) {
    const y = q.slice(0, 4), qi = Number(q.slice(5));
    const ms = [0, 1, 2].map((k) => `${y}-${String((qi - 1) * 3 + k + 1).padStart(2, "0")}`);
    const act = sumRev(ms) / EOK, tgt = QUARTER_REV_EOK[q];
    out.push(ok("정합성", `분기 매출 ${q}`, Math.abs(act / tgt - 1) <= 0.01, `가상 ${act.toFixed(2)}억 vs 기준 ${tgt}억 (${((act / tgt - 1) * 100).toFixed(2)}%)`));
  }
  for (const [ym, tgt] of [["2025-09", STUDENT_ANCHORS["2025-09"]], ["2026-09", STUDENT_ANCHORS["2026-09"]]] as const) {
    const act = aggKpi(ds, ds.campuses.map((c) => c.id), [ym])!.studentsEnd;
    out.push(ok("정합성", `재원생 ${ym}`, Math.abs(act / tgt - 1) <= 0.01, `가상 ${act} vs 기준 ${tgt}`));
  }
  let bad = 0;
  for (const e of ds.enr) {
    const p = ix.enr.get(`${e.campusId}|${prevYm(e.ym)}`);
    if (e.ym === "2024-12") continue;
    if (e.end !== (p?.end ?? 0) + e.newStudents - e.withdrawals || e.newStudents < 0) bad++;
  }
  out.push(ok("정합성", "재원생 항등식 (전월말 + 신규 − 퇴원 = 당월말)", bad === 0, `위반 ${bad}건`));
  let progBad = 0;
  const progSum = new Map<string, number>();
  for (const r of ds.prog) progSum.set(`${r.campusId}|${r.ym}`, (progSum.get(`${r.campusId}|${r.ym}`) ?? 0) + r.revenue);
  for (const [k, v] of progSum) if (ix.pl.get(k)!.tuition !== v) progBad++;
  out.push(ok("정합성", "프로그램 매출 합계 = 수강료 매출", progBad === 0, `불일치 ${progBad}건`));
  const target = ds.actualMonths.filter((ym) => sumRev([ym]) !== ds.brandRevenueTarget[ym]).length;
  out.push(ok("정합성", "캠퍼스 매출 합계 = 브랜드 월 매출", target === 0, `불일치 ${target}개월`));
  const stuBad = ds.actualMonths.filter((ym) => aggKpi(ds, ds.campuses.map((c) => c.id), [ym])!.studentsEnd !== ds.brandStudentsPath[ym]).length;
  out.push(ok("정합성", "캠퍼스 재원생 합계 = 브랜드 경로", stuBad === 0, `불일치 ${stuBad}개월`));

  // 7.2 독립 검증
  for (const q of ["2025Q3", "2026Q3"]) {
    const y = q.slice(0, 4), qi = Number(q.slice(5));
    const ms = [0, 1, 2].map((k) => `${y}-${String((qi - 1) * 3 + k + 1).padStart(2, "0")}`);
    const rev = sumRev(ms);
    let avg = 0;
    for (const ym of ms) { const k = aggKpi(ds, ds.campuses.map((c) => c.id), [ym])!; avg += k.revenue / k.arpu!; }
    const arpu = rev / avg / 1e4;
    out.push(ok("독립 검증", `분기 객단가 ${q}`, arpu >= 64 && arpu <= 68, `${arpu.toFixed(1)}만원 (기준 64~68, 공시 역산 약 66.7)`));
  }
  const share = QUARTER_REV_EOK["2026Q3"] / 568.94;
  out.push(ok("독립 검증", "영재관 ÷ 전사 매출 비중 (2026Q3)", share >= 0.25 && share <= 0.3, `${(share * 100).toFixed(1)}% (기준 25~30%, 전사 568.94억은 DART 원문)`));
  const y26 = aggKpi(ds, ds.campuses.map((c) => c.id), ["2026-09"])!, y25 = aggKpi(ds, ds.campuses.map((c) => c.id), ["2025-09"])!;
  const g = y26.studentsEnd / y25.studentsEnd - 1;
  out.push(ok("독립 검증", "재원생 전년 동월 증가율 (2026-09)", g >= 0.102 && g <= 0.112, `${(g * 100).toFixed(1)}% (보도 +10.7%)`));
  const b26 = brandKpi(ds, "2026-10", true)!;
  out.push(ok("독립 검증", "2026 YTD 브랜드 예산 달성률", b26.achievement! >= 1 && b26.achievement! <= 1.04, `${(b26.achievement! * 100).toFixed(1)}% (기준 100~104%)`));
  out.push(ok("독립 검증", "2026 YTD 영업이익률", b26.opMargin! >= 0.035 && b26.opMargin! <= 0.06, `${(b26.opMargin! * 100).toFixed(1)}% (국내학원사업부문 5.0%, 위례 적자 포함 3.5~6%)`));

  // 7.3 시나리오
  const sc = (id: string, ym: string) => aggKpi(ds, [id], [ym])!;
  const jc = sc("JUNGGYE_A", "2026-10").achievement!;
  out.push(ok("시나리오", "A 중계A 2026-10 달성률", jc >= 0.85 && jc <= 0.91, `${(jc * 100).toFixed(1)}% (기준 85~91%)`));
  const m9 = sc("MAPO", "2026-09").instructorRatio!, m10 = sc("MAPO", "2026-10").instructorRatio!;
  out.push(ok("시나리오", "B 마포 2026-09·10 강사급여 비율", [m9, m10].every((v) => v >= 0.37 && v <= 0.39), `${(m9 * 100).toFixed(1)}%, ${(m10 * 100).toFixed(1)}% (기준 37~39%)`));
  const wl = ds.actualMonths.filter((ym) => ym >= "2026-03").map((ym) => sc("WIRYE", ym).op);
  out.push(ok("시나리오", "C 위례 2026-03~10 영업이익 < 0", wl.every((v) => v < 0), `${wl.filter((v) => v < 0).length}/${wl.length}개월 적자`));
  const d7 = sc("DAECHI_A", "2026-07").achievement!, d8 = sc("DAECHI_A", "2026-08").achievement!;
  out.push(ok("시나리오", "D 대치A 2026-07·08 달성률", [d7, d8].every((v) => v >= 1.12 && v <= 1.18), `${(d7 * 100).toFixed(1)}%, ${(d8 * 100).toFixed(1)}% (기준 112~118%)`));

  // 정상 캠퍼스 가드
  const scen = (id: string, ym: string) =>
    (id === "WIRYE") || (id === "JUNGGYE_A" && ym >= "2026-08") || (id === "MAPO" && ym >= "2026-09") || (id === "DAECHI_A" && (ym === "2026-07" || ym === "2026-08"));
  let minAch = 9, maxWd = 0, minMargin = 9, maxInstGap = -9;
  for (const ym of ds.actualMonths) {
    const act = ds.campuses.filter((c) => ix.pl.has(`${c.id}|${ym}`));
    const ks = act.map((c) => [c.id, aggKpi(ds, [c.id], [ym])!] as const);
    const avgInst = ks.reduce((s, [, k]) => s + k.instructorRatio!, 0) / ks.length;
    for (const [id, k] of ks) {
      if (scen(id, ym)) continue;
      minAch = Math.min(minAch, k.achievement ?? 9); maxWd = Math.max(maxWd, k.withdrawalRate ?? 0);
      minMargin = Math.min(minMargin, k.opMargin!); maxInstGap = Math.max(maxInstGap, k.instructorRatio! - avgInst);
    }
  }
  out.push(ok("시나리오", "정상 캠퍼스 최소 달성률 ≥ 96%", minAch >= 0.96, `${(minAch * 100).toFixed(1)}%`));
  out.push(ok("시나리오", "정상 캠퍼스 최대 퇴원율 ≤ 3.9%", maxWd <= 0.039, `${(maxWd * 100).toFixed(2)}%`));
  out.push(ok("시나리오", "정상 캠퍼스 최소 영업이익률 ≥ 1.0%", minMargin >= 0.01, `${(minMargin * 100).toFixed(2)}%`));
  out.push(ok("시나리오", "정상 캠퍼스 강사인건비율 격차 ≤ +3%p", maxInstGap <= 0.03, `${(maxInstGap * 100).toFixed(2)}%p`));

  // 7.4 오탐
  const expected = (ym: string): Record<string, string[]> => {
    const e: Record<string, string[]> = {};
    if (ym >= "2026-03") e.WIRYE = ["R4"];
    if (ym === "2026-07" || ym === "2026-08") e.DAECHI_A = ["R5"];
    if (ym === "2026-08") e.JUNGGYE_A = ["R2"];
    if (ym === "2026-09") { e.JUNGGYE_A = ["R1", "R2"]; e.MAPO = ["R3", "R4"]; }
    if (ym === "2026-10") { e.JUNGGYE_A = ["R1", "R2"]; e.MAPO = ["R3", "R4"]; }
    return e;
  };
  const mism: string[] = [];
  for (const ym of ds.actualMonths) {
    const got = Object.fromEntries(detectAlerts(ds, ym).map((a) => [a.campusId, a.rules.map((r) => r.id).sort()]));
    const exp = expected(ym);
    const keys = new Set([...Object.keys(got), ...Object.keys(exp)]);
    for (const k of keys) if (JSON.stringify(got[k] ?? []) !== JSON.stringify((exp[k] ?? []).sort())) mism.push(`${ym} ${k} 기대 ${exp[k] ?? "-"} / 실제 ${got[k] ?? "-"}`);
  }
  out.push(ok("오탐", "전 기간 알림이 기대표와 일치 (오탐·미탐 0건)", mism.length === 0, mism.length ? mism.slice(0, 5).join("; ") : "일치"));
  return out;
}
