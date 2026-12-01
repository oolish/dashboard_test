import { getDataset } from "@/lib/data";
import { aggKpi, allCampusIds, indexOf, yearAgo, ytdMonths } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";
import { AboutBox } from "@/components/AboutBox";
import { Dashboard, type BoardCampus, type BoardPayload } from "@/components/Dashboard";

/** 월·YTD는 클라이언트가 바꾸므로 여기서는 전 기간 KPI를 한 번에 내려준다. */
export default async function Home() {
  const ds = await getDataset();
  const ids = allCampusIds(ds);
  const ix = indexOf(ds);
  const brandCombo = ds.budgetMonths.map((m) => {
    const act = ds.actualMonths.includes(m) ? aggKpi(ds, ids, [m])!.revenue / 1e8 : undefined;
    const bud = ids.reduce((s, id) => s + (ix.bud.get(`${id}|${m}`)?.revenue ?? 0), 0) / 1e8;
    const pm = yearAgo(m); const pr = m >= "2026-01" && ds.actualMonths.includes(pm) ? aggKpi(ds, ids, [pm])!.revenue / 1e8 : undefined;
    return { ym: m, actual: act, budget: bud, prior: pr };
  });
  const campuses: BoardCampus[] = ds.campuses.map((c) => {
    const monthly: BoardCampus["monthly"] = {};
    const ytd: BoardCampus["ytd"] = {};
    for (const m of ds.actualMonths) {
      const mk = aggKpi(ds, [c.id], [m]);
      if (mk) monthly[m] = mk;
      const yk = aggKpi(ds, [c.id], ytdMonths(m, ds));
      if (yk) ytd[m] = yk;
    }
    return {
      id: c.id, name: c.name.replace("캠퍼스(가상)", ""), region: c.region, isNew: c.isNew,
      monthly, ytd,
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
    };
  });
  const payload: BoardPayload = {
    actualMonths: ds.actualMonths, budgetMonths: ds.budgetMonths, brandCombo, campuses,
    alertsByYm: Object.fromEntries(ds.actualMonths.map((m) => [m, detectAlerts(ds, m)])),
  };
  return (
    <div className="space-y-4">
      <AboutBox />
      <Dashboard p={payload} />
    </div>
  );
}
