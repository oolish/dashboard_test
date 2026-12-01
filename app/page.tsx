import { getDataset } from "@/lib/data";
import { SP, parseSp } from "@/lib/view";
import { aggKpi, allCampusIds, indexOf, yearAgo } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";
import { AboutBox } from "@/components/AboutBox";
import { Dashboard, type BoardCampus, type BoardPayload } from "@/components/Dashboard";

export default async function Home({ searchParams }: { searchParams: SP }) {
  const ds = await getDataset(); const { ym, ytd } = await parseSp(searchParams, ds);
  const ids = allCampusIds(ds);
  const months = ytd ? ds.actualMonths.filter((m) => m.slice(0, 4) === ym.slice(0, 4) && m <= ym) : [ym];
  const ix = indexOf(ds);
  const brandCombo = ds.budgetMonths.map((m) => {
    const act = ds.actualMonths.includes(m) ? aggKpi(ds, ids, [m])!.revenue / 1e8 : undefined;
    const bud = ids.reduce((s, id) => s + (ix.bud.get(`${id}|${m}`)?.revenue ?? 0), 0) / 1e8;
    const pm = yearAgo(m); const pr = m >= "2026-01" && ds.actualMonths.includes(pm) ? aggKpi(ds, ids, [pm])!.revenue / 1e8 : undefined;
    return { ym: m, actual: act, budget: bud, prior: pr };
  });
  const py = yearAgo(ym);
  const campuses: BoardCampus[] = ds.campuses.map((c) => ({
    id: c.id, name: c.name.replace("캠퍼스(가상)", ""), region: c.region, isNew: c.isNew,
    kpi: aggKpi(ds, [c.id], months)!,
    prior: ds.actualMonths.includes(py) ? aggKpi(ds, [c.id], [py]) : null,
    monthSeries: ds.budgetMonths.map((m) => {
      const pm = yearAgo(m);
      return {
        ym: m,
        rev: ix.pl.get(`${c.id}|${m}`)?.revenue ?? 0,
        bud: ix.bud.get(`${c.id}|${m}`)?.revenue ?? 0,
        prior: m >= "2026-01" && ds.actualMonths.includes(pm) ? ix.pl.get(`${c.id}|${pm}`)?.revenue : undefined,
        stu: ix.enr.get(`${c.id}|${m}`)?.end ?? 0,
      };
    }),
  })).filter((c) => c.kpi);
  const payload: BoardPayload = {
    ym, ytd, actualMonths: ds.actualMonths, budgetMonths: ds.budgetMonths, brandCombo, campuses,
    alerts: detectAlerts(ds, ym),
  };
  return (
    <div className="space-y-4">
      <AboutBox />
      <Dashboard p={payload} />
    </div>
  );
}
