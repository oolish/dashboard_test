import { Dataset } from "@/lib/seed/generate";
import { aggKpi, allCampusIds, brandKpi, prevYm, yoy } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";

const r1 = (v: number | null) => (v == null ? null : Math.round(v * 10) / 10);
export interface ReportInput {
  ym: string; scope: string;
  brand: Record<string, number | null>; ytd: Record<string, number | null>; prev_month: Record<string, number | null>;
  anomalies: { campus: string; severity: string; rules: string[]; facts: Record<string, number | null> }[];
}
const brandBlock = (k: NonNullable<ReturnType<typeof brandKpi>>) => ({
  revenue_eok: r1(k.revenue / 1e8), revenue_budget_eok: r1(k.revenueBudget == null ? null : k.revenueBudget / 1e8),
  achievement_pct: r1(k.achievement == null ? null : k.achievement * 100), op_margin_pct: r1((k.opMargin ?? 0) * 100),
  students_end: k.studentsEnd, withdrawal_rate_pct: r1(k.withdrawalRate == null ? null : k.withdrawalRate * 100),
  arpu_manwon: r1((k.arpu ?? 0) / 1e4), instructor_ratio_pct: r1((k.instructorRatio ?? 0) * 100),
});
export function buildInput(ds: Dataset, ym: string): ReportInput {
  const k = brandKpi(ds, ym, false)!, ytd = brandKpi(ds, ym, true)!;
  const pk = ds.actualMonths.includes(prevYm(ym)) ? brandKpi(ds, prevYm(ym), false) : null;
  const y = yoy(ds, allCampusIds(ds), ym);
  const brand = { ...brandBlock(k), revenue_yoy_pct: r1(y ? y.revenuePct * 100 : null), students_yoy: y ? y.studentsDelta : null };
  return {
    ym, scope: "CMS영재관 (가상 데이터)", brand,
    ytd: { revenue_eok: r1(ytd.revenue / 1e8), achievement_pct: r1((ytd.achievement ?? 0) * 100), op_margin_pct: r1((ytd.opMargin ?? 0) * 100) },
    prev_month: pk ? { revenue_eok: r1(pk.revenue / 1e8), achievement_pct: r1((pk.achievement ?? 0) * 100), students_end: pk.studentsEnd } : {},
    anomalies: detectAlerts(ds, ym).slice(0, 5).map((a) => {
      const x = aggKpi(ds, [a.campusId], [ym])!;
      return { campus: a.campusName, severity: a.severity, rules: a.rules.map((r) => r.id),
        facts: { achievement_pct: r1(x.achievement == null ? null : x.achievement * 100), withdrawal_rate_pct: r1(x.withdrawalRate == null ? null : x.withdrawalRate * 100),
          instructor_ratio_pct: r1((x.instructorRatio ?? 0) * 100), op_margin_pct: r1((x.opMargin ?? 0) * 100) } };
    }),
  };
}
