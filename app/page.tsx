import Link from "next/link";
import { getDataset } from "@/lib/data";
import { SP, parseSp, achColor, sevStyle } from "@/lib/view";
import { aggKpi, allCampusIds, brandKpi, indexOf, yearAgo, yoy } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";
import { delta, deltaNum, eok, manwon, num, pct } from "@/lib/format";
import { AchievementBars, Bridge, RevenueCombo, Spark } from "@/components/Charts";
import { indexOfYm, ymOfIndex } from "@/lib/seed/generate";
import { AboutBox } from "@/components/AboutBox";

export default async function Home({ searchParams }: { searchParams: SP }) {
  const ds = await getDataset(); const { ym, ytd } = await parseSp(searchParams, ds);
  const k = brandKpi(ds, ym, ytd)!; const ids = allCampusIds(ds);
  const y = yoy(ds, ids, ym);
  const last12 = Array.from({ length: 12 }, (_, i) => ymOfIndex(indexOfYm(ym) - 11 + i)).filter((m) => ds.actualMonths.includes(m));
  const series = (f: (x: NonNullable<ReturnType<typeof brandKpi>>) => number | null) => last12.map((m) => f(brandKpi(ds, m, false)!) ?? 0);
  const alerts = detectAlerts(ds, ym);

  const ix = indexOf(ds);
  const combo = ds.budgetMonths.map((m) => {
    const act = ds.actualMonths.includes(m) ? aggKpi(ds, ids, [m])!.revenue / 1e8 : undefined;
    const bud = ids.reduce((s, id) => s + (ix.bud.get(`${id}|${m}`)?.revenue ?? 0), 0) / 1e8;
    const pm = yearAgo(m); const pr = m >= "2026-01" && ds.actualMonths.includes(pm) ? aggKpi(ds, ids, [pm])!.revenue / 1e8 : undefined;
    return { ym: m, actual: act, budget: bud, prior: pr };
  });
  const bars = ds.campuses.map((c) => ({ name: c.name.replace("캠퍼스(가상)", ""), v: (aggKpi(ds, [c.id], ytd ? ds.actualMonths.filter((m) => m.slice(0, 4) === ym.slice(0, 4) && m <= ym) : [ym])?.achievement ?? NaN) * 100 }))
    .filter((b) => !Number.isNaN(b.v)).sort((a, b) => a.v - b.v);
  const mk = brandKpi(ds, ym, false)!;

  const cards = [
    { t: "매출", v: eok(k.revenue), s: `예산 ${eok(k.revenueBudget)}${y && !ytd ? ` · 전년 ${delta(y.revenuePct)}` : ""}`, spark: series((x) => x.revenue / 1e8), cls: "" },
    { t: "예산 달성률", v: pct(k.achievement), s: "95% 미만 경고", spark: series((x) => (x.achievement ?? 0) * 100), cls: achColor(k.achievement) },
    { t: "영업이익률", v: pct(k.opMargin), s: `영업이익 ${eok(k.op)} · 학원 평균 가정 약 5%`, spark: series((x) => (x.opMargin ?? 0) * 100), cls: (k.opMargin ?? 0) < 0 ? "text-red-600" : "" },
    { t: "재원생", v: `${num(k.studentsEnd)}명`, s: y ? `전년 동월 ${deltaNum(y.studentsDelta)}명 (${delta(y.studentsPct)})` : "전년 비교 없음 (2025년)", spark: series((x) => x.studentsEnd), cls: "" },
    { t: "객단가", v: manwon(k.arpu), s: `수강료 기준 ${manwon(k.tuitionArpu)}`, spark: series((x) => (x.arpu ?? 0) / 1e4), cls: "" },
    { t: "강사인건비율", v: pct(k.instructorRatio), s: "캠퍼스 평균 +5%p 초과 시 경고", spark: series((x) => (x.instructorRatio ?? 0) * 100), cls: "" },
  ];

  return (
    <div className="space-y-5">
      <AboutBox />
      <h1 className="text-lg font-bold text-navy">요약 · {ym} {ytd ? "(YTD)" : "(월)"}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div key={c.t} className="card">
            <div className="text-xs font-semibold text-slate-500">{c.t}</div>
            <div className={`mt-1 text-2xl font-bold ${c.cls}`}>{c.v}</div>
            <div className="mb-1 min-h-8 text-xs text-slate-500">{c.s}</div>
            <Spark data={c.spark} />
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="mb-2 text-sm font-semibold">월별 매출 (억원) · 막대 실적 / 선 예산 / 점선 전년(2026년부터)</div>
          <RevenueCombo data={combo} />
        </div>
        <div className="card">
          <div className="mb-2 text-sm font-semibold">규칙 기반 이상치 ({ym})</div>
          {alerts.length === 0 && <div className="text-sm text-slate-500">이상치 없음</div>}
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li key={a.campusId}>
                <Link href={`/campus?ym=${ym}&mode=${ytd ? "ytd" : "month"}&campus=${a.campusId}`} className="block rounded border border-slate-200 p-2 hover:bg-slate-50">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${sevStyle[a.severity]}`}>{a.severity}</span>{a.campusName}
                    {a.ramp && <span className="rounded bg-blue-50 px-1.5 text-xs text-blue-700">램프업</span>}
                  </div>
                  {a.rules.map((r) => <div key={r.id} className="mt-1 text-xs text-slate-600"><b>{r.id}</b> {r.text}</div>)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card"><div className="mb-2 text-sm font-semibold">캠퍼스별 예산 달성률 {ytd ? "(YTD)" : ""}</div><AchievementBars data={bars} /></div>
        <div className="card">
          <div className="mb-2 text-sm font-semibold">재원생 브리지 ({ym})</div>
          <Bridge prev={mk.studentsPrev ?? 0} nw={mk.newStudents} wd={mk.withdrawals} end={mk.studentsEnd} />
          <div className="text-xs text-slate-500">전월말 {num(mk.studentsPrev)} + 신규 {num(mk.newStudents)} − 퇴원 {num(mk.withdrawals)} = 당월말 {num(mk.studentsEnd)} (퇴원율 {pct(mk.withdrawalRate)})</div>
        </div>
      </div>
    </div>
  );
}
