import { getDataset } from "@/lib/data";
import { SP, parseSp } from "@/lib/view";
import { ReportClient } from "@/components/ReportClient";

export default async function ReportPage({ searchParams }: { searchParams: SP }) {
  const ds = await getDataset(); const { ym } = await parseSp(searchParams, ds);
  const hasKey = !!process.env.ANTHROPIC_API_KEY;
  return (
    <div className="space-y-3">
      <h1 className="text-lg font-bold text-navy">AI 보고서 · {ym}</h1>
      {!hasKey && <div className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">ANTHROPIC_API_KEY가 설정되지 않아 <b>로컬 템플릿 초안</b>을 생성합니다 (AI 미사용). 키를 <code>.env.local</code>에 넣고 서버를 다시 시작하면 Claude가 작성합니다.</div>}
      <ReportClient ym={ym} />
    </div>
  );
}
