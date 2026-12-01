// 이상치 규칙. docs/KPI_RULES.md §2
import { Dataset, indexOfYm, ymOfIndex } from "@/lib/seed/generate";
import { aggKpi, indexOf, prevYm } from "@/lib/kpi";

export const T = {
  achWarn: 0.95, achInfo: 1.10, wdAbs: 0.04, wdPlus: 0.02, wdSevere: 0.04, instPlus: 0.05, minHistory: 6, rampMonths: 12,
};
export type Severity = "심각" | "경고" | "정보";
export interface Alert {
  campusId: string; campusName: string; severity: Severity; ramp: boolean;
  rules: { id: string; text: string }[];
}
const order: Record<Severity, number> = { 심각: 0, 경고: 1, 정보: 2 };
const p1 = (v: number) => `${(v * 100).toFixed(1)}%`;

function monthsBetween(open: string, ym: string) {
  const [oy, om] = open.split("-").map(Number); const [y, m] = ym.split("-").map(Number);
  return (y - oy) * 12 + (m - om);
}

export function detectAlerts(ds: Dataset, ym: string): Alert[] {
  const ix = indexOf(ds);
  const active = ds.campuses.filter((c) => ix.pl.has(`${c.id}|${ym}`));
  const k = Object.fromEntries(active.map((c) => [c.id, aggKpi(ds, [c.id], [ym])!]));
  const avgInst = active.reduce((s, c) => s + (k[c.id].instructorRatio ?? 0), 0) / active.length;
  const out: Alert[] = [];
  for (const c of active) {
    const x = k[c.id];
    const rules: { id: string; text: string; sev: Severity }[] = [];
    const ramp = monthsBetween(c.open, ym) < T.rampMonths;
    // R1
    if (x.achievement != null && x.achievement < T.achWarn) {
      const pk = aggKpi(ds, [c.id], [prevYm(ym)]);
      const sev: Severity = pk?.achievement != null && pk.achievement < T.achWarn ? "심각" : "경고";
      rules.push({ id: "R1", sev, text: `매출 목표 달성률 ${p1(x.achievement)}${sev === "심각" ? " (2개월 연속 95% 미만)" : ""}` });
    }
    // R2 / R6
    if (x.withdrawalRate != null) {
      const hist: number[] = [];
      for (let i = 1; i <= 12; i++) {
        const h = aggKpi(ds, [c.id], [ymOfIndex(indexOfYm(ym) - i)]);
        if (h?.withdrawalRate != null) hist.push(h.withdrawalRate);
      }
      const avg = hist.length ? hist.reduce((a, b) => a + b, 0) / hist.length : null;
      if (avg != null && hist.length >= T.minHistory && x.withdrawalRate > avg + T.wdPlus) {
        const sev: Severity = x.withdrawalRate > avg + T.wdSevere ? "심각" : "경고";
        rules.push({ id: "R2", sev, text: `퇴원율 ${p1(x.withdrawalRate)} (직전 12개월 평균 ${p1(avg)} 대비 +${((x.withdrawalRate - avg) * 100).toFixed(1)}%p)` });
      } else if (x.withdrawalRate > T.wdAbs) {
        rules.push({ id: "R6", sev: "경고", text: `퇴원율 ${p1(x.withdrawalRate)} (4% 초과)` });
      }
    }
    // R3
    if (x.instructorRatio != null && x.instructorRatio > avgInst + T.instPlus) {
      rules.push({ id: "R3", sev: "경고", text: `강사인건비율 ${p1(x.instructorRatio)} (전체 평균 ${p1(avgInst)} 대비 +${((x.instructorRatio - avgInst) * 100).toFixed(1)}%p)` });
    }
    // R4
    if (x.op < 0) {
      rules.push({ id: "R4", sev: ramp ? "정보" : "경고", text: `영업이익 적자 (이익률 ${p1(x.opMargin ?? 0)})${ramp ? " · 램프업" : ""}` });
    }
    // R5
    if (x.achievement != null && x.achievement >= T.achInfo) {
      rules.push({ id: "R5", sev: "정보", text: `매출 목표 초과 달성 ${p1(x.achievement)}` });
    }
    if (rules.length) {
      const severity = rules.map((r) => r.sev).sort((a, b) => order[a] - order[b])[0];
      out.push({ campusId: c.id, campusName: c.name, severity, ramp, rules: rules.map(({ id, text }) => ({ id, text })) });
    }
  }
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}
