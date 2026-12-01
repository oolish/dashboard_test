import { getDataset } from "@/lib/data";
import { SP, parseSp } from "@/lib/view";
import { aggKpi, indexOf, ytdMonths, yearAgo } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";
import { indexOfYm, ymOfIndex } from "@/lib/seed/generate";
import { CampusTable, type CampusRowData } from "@/components/CampusTable";

export default async function CampusPage({ searchParams }: { searchParams: SP }) {
  const ds = await getDataset(); const { ym, ytd, campus } = await parseSp(searchParams, ds);
  const months = ytd ? ytdMonths(ym, ds) : [ym];
  const alerts = Object.fromEntries(detectAlerts(ds, ym).map((a) => [a.campusId, a]));
  const ix = indexOf(ds);
  const py = yearAgo(ym);

  const rows: CampusRowData[] = ds.campuses.flatMap((c) => {
    const k = aggKpi(ds, [c.id], months);
    if (!k) return [];
    const cur = aggKpi(ds, [c.id], [ym]);
    const pr = ds.actualMonths.includes(py) ? aggKpi(ds, [c.id], [py]) : null;
    const b = ix.bud.get(`${c.id}|${ym}`);
    const pRow = ix.pl.get(`${c.id}|${ym}`);
    const hist = Array.from({ length: 12 }, (_, i) => ymOfIndex(indexOfYm(ym) - 11 + i)).filter((m) => ix.pl.has(`${c.id}|${m}`));
    const a = alerts[c.id];
    return [{
      id: c.id,
      name: c.name.replace("캠퍼스(가상)", ""),
      region: c.region,
      isNew: c.isNew,
      kpi: k,
      alert: a ? { severity: a.severity, rules: a.rules } : null,
      plLines: cur ? [
        { name: "매출", actual: cur.revenue, budget: b?.revenue ?? null, prior: pr?.revenue ?? null, bold: true },
        { name: "· 강사급여", actual: pRow?.instructor ?? null, budget: null, prior: null },
        { name: "· 임차·감가·기타 직접비", actual: pRow ? pRow.direct - pRow.instructor : null, budget: null, prior: null },
        { name: "직접비 합계", actual: cur.direct, budget: b?.direct ?? null, prior: pr?.direct ?? null },
        { name: "지점 공헌이익", actual: cur.contribution, budget: b ? b.revenue - b.direct : null, prior: pr?.contribution ?? null, bold: true },
        { name: "본사공통비 배부 (10%)", actual: cur.alloc, budget: b?.alloc ?? null, prior: pr?.alloc ?? null },
        { name: "영업이익", actual: cur.op, budget: cur.opBudget, prior: pr?.op ?? null, bold: true },
      ] : [],
      histRev: hist.map((m) => ({ ym: m, v: +(aggKpi(ds, [c.id], [m])!.revenue / 1e8).toFixed(2) })),
      histStu: hist.map((m) => ({ ym: m, v: aggKpi(ds, [c.id], [m])!.studentsEnd })),
    }];
  });

  return (
    <div>
      <h1 className="mb-3 text-lg font-bold text-navy">캠퍼스 손익·운영 · {ym} {ytd ? "(YTD 누적)" : "(당월)"}</h1>
      <CampusTable rows={rows} ym={ym} ytd={ytd} initialCampus={campus} />
      <p className="mt-2 text-xs text-slate-500">
        목표 달성률 = 실제 매출 ÷ 매출 목표 · 공헌이익률 = (매출 − 캠퍼스 직접비) ÷ 매출(원장 책임 지표) · 정원 가동률 = 월말 재원생 ÷ 정원. 램프업 캠퍼스(위례)의 초기 적자는 회색으로 구분합니다.
      </p>
    </div>
  );
}
