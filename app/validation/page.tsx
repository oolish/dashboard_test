import { getDataset } from "@/lib/data";
import { validate } from "@/lib/seed/validate";
import { loadAnchors } from "@/lib/anchors";

export default async function ValidationPage() {
  const ds = await getDataset(); const checks = validate(ds); const anchors = loadAnchors();
  const groups = ["정합성", "독립 검증", "시나리오", "오탐"] as const;
  const used = anchors.filter((a) => a.used_in_validation === "Y");
  const assume = anchors.filter((a) => a.source_grade === "가정");
  const ctx = anchors.filter((a) => a.used_in_validation !== "Y" && a.source_grade !== "가정");
  const fail = checks.filter((c) => !c.pass).length;
  return (
    <div className="space-y-5">
      <h1 className="text-lg font-bold text-navy">데이터 검증</h1>
      <div className={`rounded border p-3 text-sm ${fail ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"}`}>
        검증 {checks.length}건 중 {checks.length - fail}건 통과{fail ? `, ${fail}건 실패` : ""}.
        <b> 분기 매출·재원생 일치는 생성 시 기준값에 맞춰 배분한 결과라 통과가 당연합니다.</b> 아래 &quot;독립 검증&quot;이 실제 설득력을 갖는 항목입니다.
      </div>
      {groups.map((g) => (
        <div key={g} className="card p-0 overflow-x-auto">
          <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold">{g}</div>
          <table className="w-full"><tbody>
            {checks.filter((c) => c.group === g).map((c) => (
              <tr key={c.name}><td className="td w-16"><span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${c.pass ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{c.pass ? "PASS" : "FAIL"}</span></td>
                <td className="td">{c.name}</td><td className="td text-slate-500">{c.detail}</td></tr>
            ))}
          </tbody></table>
        </div>
      ))}
      <div className="card p-0 overflow-x-auto">
        <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold">검증에 쓴 기준값 (출처 등급 포함)</div>
        <table className="w-full"><thead><tr>{["ID", "범위", "항목", "기간", "값", "등급", "출처"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>
          {used.map((a) => <tr key={a.anchor_id}><td className="td">{a.anchor_id}</td><td className="td">{a.scope}</td><td className="td">{a.metric}</td><td className="td">{a.period}</td><td className="td">{a.value}{a.unit}</td><td className="td">{a.source_grade}</td><td className="td text-xs text-slate-500">{a.source}</td></tr>)}
        </tbody></table>
      </div>
      <div className="card p-0 overflow-x-auto">
        <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold">가정값 (공시·보도에 없는 값)</div>
        <table className="w-full"><tbody>
          {assume.map((a) => <tr key={a.anchor_id}><td className="td">{a.anchor_id}</td><td className="td">{a.metric} {a.period}</td><td className="td">{a.value}{a.unit}</td><td className="td text-xs text-slate-500">{a.note}</td></tr>)}
        </tbody></table>
      </div>
      <div className="card text-sm leading-relaxed text-slate-700">
        <div className="mb-1 font-semibold">해석 주의</div>
        <ul className="list-disc space-y-1 pl-5">
          <li>CMS영재관의 매출·재원생은 DART 사업부 공시가 아니라 보도 기반입니다. 분기보고서에는 영재관 단독 수치가 없습니다.</li>
          <li>2025Q1(132억)과 2026Q1(152억)은 서로에서 역산한 순환 가정입니다.</li>
          <li>영업이익률은 국내학원사업부문 5.0%(DART)를 학원 평균으로 적용한 가정입니다. 영재관 단독 이익률은 공시되지 않았습니다.</li>
          <li>강사급여 비율 30%는 전사 28.2%(2026 1~3분기, DART)보다 높게 둔 가정입니다.</li>
          <li>캠퍼스는 모두 가상입니다. 실제 영재관은 서울 8·경기 5·인천 1개 지역(등기 지점 약 40개)에 있으며, 위례는 가상 신규 개원입니다.</li>
        </ul>
      </div>
      <details className="card text-sm"><summary className="cursor-pointer font-semibold">참고용 기준값 ({ctx.length}건, 검증 제외)</summary>
        <table className="mt-2 w-full"><tbody>
          {ctx.map((a) => <tr key={a.anchor_id}><td className="td">{a.anchor_id}</td><td className="td">{a.scope} {a.metric} {a.period}</td><td className="td">{a.value}{a.unit}</td><td className="td">{a.source_grade}</td><td className="td text-xs text-slate-500">{a.note}</td></tr>)}
        </tbody></table></details>
    </div>
  );
}
