import { getDataset } from "@/lib/data";
import { SP, parseSp } from "@/lib/view";
import { PROGRAMS } from "@/lib/seed/generate";
import { yearAgo, prevYm } from "@/lib/kpi";
import { eok, num } from "@/lib/format";
import { ProgramStack } from "@/components/Charts";

export default async function ProgramPage({ searchParams }: { searchParams: SP }) {
  const ds = await getDataset(); const { ym } = await parseSp(searchParams, ds);
  const rev: Record<string, Record<string, number>> = {}; const seats: Record<string, Record<string, number>> = {};
  for (const r of ds.prog) {
    (rev[r.ym] ??= {})[r.programId] = (rev[r.ym][r.programId] ?? 0) + r.revenue;
    (seats[r.ym] ??= {})[r.programId] = (seats[r.ym][r.programId] ?? 0) + r.seats;
  }
  const data = ds.actualMonths.map((m) => ({ ym: m, ...Object.fromEntries(PROGRAMS.map((p) => [p.name, (rev[m][p.id] ?? 0) / 1e8])) }));
  const colors = ["#14284b", "#2563eb", "#64748b", "#16a34a", "#d97706"];
  const py = ds.actualMonths.includes(yearAgo(ym)) ? yearAgo(ym) : null;
  const pm = ds.actualMonths.includes(prevYm(ym)) ? prevYm(ym) : null;
  const tot = PROGRAMS.reduce((s, p) => s + (seats[ym][p.id] ?? 0), 0);
  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold text-navy">프로그램 · {ym}</h1>
      <div className="card"><div className="mb-2 text-sm font-semibold">프로그램별 수강료 매출 (억원, 월별 스택)</div><ProgramStack data={data} keys={PROGRAMS.map((p) => p.name)} colors={colors} /></div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead><tr>{["프로그램", "월 수강료", "좌석 수", "비중", "전월 대비", "전년 동월 대비", "수강료 매출"].map((h, i) => <th key={h} className={`th ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>
            {PROGRAMS.map((p) => {
              const s = seats[ym][p.id] ?? 0;
              const d = (o: string | null) => (o ? s - (seats[o][p.id] ?? 0) : null);
              const f = (v: number | null) => (v == null ? "-" : `${v >= 0 ? "▲" : "▼"} ${Math.abs(v).toLocaleString("ko-KR")}`);
              return (<tr key={p.id}><td className="td font-medium">{p.name}</td><td className="td text-right">{num(p.fee)}원</td><td className="td text-right">{num(s)}</td>
                <td className="td text-right">{((s / tot) * 100).toFixed(1)}%</td><td className="td text-right">{f(d(pm))}</td><td className="td text-right">{f(d(py))}</td>
                <td className="td text-right">{eok(rev[ym][p.id], 2)}</td></tr>);
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">프로그램 구성, 수강료, 좌석 비중은 모두 가정입니다 (일부 수강료는 prompie 교습비 등록정보 예시 참고). 좌석 ÷ 재원생 ≈ 1.0.</p>
    </div>
  );
}
