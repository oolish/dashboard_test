import Link from "next/link";
import { getDataset } from "@/lib/data";
import { SP, parseSp } from "@/lib/view";
import { aggKpi, indexOf, ytdMonths, yearAgo } from "@/lib/kpi";
import { detectAlerts } from "@/lib/anomaly";
import { achColor, eok, mil, num, pct, sevStyle } from "@/lib/format";
import { Trend } from "@/components/Charts";
import { indexOfYm, ymOfIndex } from "@/lib/seed/generate";

export default async function CampusPage({ searchParams }: { searchParams: SP }) {
  const ds = await getDataset(); const { ym, ytd, campus } = await parseSp(searchParams, ds);
  const months = ytd ? ytdMonths(ym, ds) : [ym];
  const alerts = Object.fromEntries(detectAlerts(ds, ym).map((a) => [a.campusId, a]));
  const rows = ds.campuses.map((c) => ({ c, k: aggKpi(ds, [c.id], months) })).filter((r) => r.k)
    .sort((a, b) => b.k!.revenue - a.k!.revenue);
  const qs = `ym=${ym}&mode=${ytd ? "ytd" : "month"}`;
  const sel = campus ? ds.campuses.find((c) => c.id === campus) : undefined;
  const ix = indexOf(ds);

  let detail = null;
  if (sel) {
    const cur = aggKpi(ds, [sel.id], [ym]);
    const py = ds.actualMonths.includes(yearAgo(ym)) ? aggKpi(ds, [sel.id], [yearAgo(ym)]) : null;
    const b = ix.bud.get(`${sel.id}|${ym}`);
    const line = (name: string, a: number | null, bud: number | null, p: number | null) => (
      <tr key={name}><td className="td">{name}</td><td className="td text-right">{mil(a)}</td><td className="td text-right">{mil(bud)}</td>
        <td className={`td text-right ${a != null && bud != null && a - bud < 0 ? "text-red-600" : ""}`}>{a != null && bud != null ? mil(a - bud) : "-"}</td><td className="td text-right">{mil(p)}</td></tr>
    );
    const hist = Array.from({ length: 12 }, (_, i) => ymOfIndex(indexOfYm(ym) - 11 + i)).filter((m) => ix.pl.has(`${sel.id}|${m}`));
    detail = cur && (
      <div className="card mt-5 space-y-4">
        <div className="flex items-center gap-2 text-base font-bold text-navy">{sel.name} · {ym} 손익계산서 (월)
          <Link href={`/campus?${qs}`} className="ml-auto text-xs font-normal text-slate-500 underline">닫기</Link></div>
        <table className="w-full"><thead><tr><th className="th">항목</th><th className="th text-right">실적</th><th className="th text-right">예산</th><th className="th text-right">차이</th><th className="th text-right">전년</th></tr></thead>
          <tbody>
            {line("매출", cur.revenue, b?.revenue ?? null, py?.revenue ?? null)}
            {line("직접비", cur.direct, b?.direct ?? null, py?.direct ?? null)}
            {line("공헌이익", cur.contribution, b ? b.revenue - b.direct : null, py?.contribution ?? null)}
            {line("본사공통비 배부", cur.alloc, b?.alloc ?? null, py?.alloc ?? null)}
            {line("영업이익", cur.op, cur.opBudget, py?.op ?? null)}
          </tbody></table>
        <div className="grid gap-4 md:grid-cols-2">
          <div><div className="mb-1 text-sm font-semibold">매출 추이 (억원)</div><Trend unit="억" data={hist.map((m) => ({ ym: m, v: +(aggKpi(ds, [sel.id], [m])!.revenue / 1e8).toFixed(2) }))} /></div>
          <div><div className="mb-1 text-sm font-semibold">재원생 추이 (명)</div><Trend unit="명" color="#16a34a" data={hist.map((m) => ({ ym: m, v: aggKpi(ds, [sel.id], [m])!.studentsEnd }))} /></div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-3 text-lg font-bold text-navy">캠퍼스 · {ym} {ytd ? "(YTD)" : "(월)"}</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead><tr>{["캠퍼스", "매출", "계획 대비", "영업이익", "이익률", "재원생", "퇴원율", "강사인건비율", "상태"].map((h, i) => <th key={h} className={`th ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(({ c, k }) => {
              const a = alerts[c.id]; const x = k!;
              return (
                <tr key={c.id} className={`hover:bg-slate-50 ${campus === c.id ? "bg-navy-light" : ""}`}>
                  <td className="td font-medium"><Link href={`/campus?${qs}&campus=${c.id}`} className="text-navy hover:underline">{c.name}</Link>{c.isNew && <span className="ml-1 rounded bg-blue-50 px-1.5 text-xs text-blue-700">램프업</span>}</td>
                  <td className="td text-right">{eok(x.revenue, 2)}</td>
                  <td className={`td text-right ${achColor(x.achievement)}`}>{pct(x.achievement)}</td>
                  <td className={`td text-right ${x.op < 0 ? "text-red-600" : ""}`}>{mil(x.op)}</td>
                  <td className={`td text-right ${x.op < 0 ? "text-red-600" : ""}`}>{pct(x.opMargin)}</td>
                  <td className="td text-right">{num(x.studentsEnd)}</td>
                  <td className={`td text-right ${(x.withdrawalRate ?? 0) > 0.04 ? "text-red-600" : ""}`}>{pct(x.withdrawalRate)}</td>
                  <td className="td text-right">{pct(x.instructorRatio)}</td>
                  <td className="td text-right">{a ? <span className={`rounded px-1.5 py-0.5 text-xs ${sevStyle[a.severity]}`}>{a.severity} {a.rules.map((r) => r.id).join("·")}</span> : <span className="text-xs text-slate-400">정상</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">계획 대비는 실제 매출 ÷ 그달 계획입니다. 상태는 선택한 월 기준 규칙 결과입니다. 캠퍼스 이름을 누르면 손익계산서와 12개월 추이를 아래에 표시합니다.</p>
      {detail}
    </div>
  );
}
