import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getDataset } from "@/lib/data";
import { buildInput } from "@/lib/report/input";
import { verifyNumbers } from "@/lib/report/verify";
import { templateReport } from "@/lib/report/template";
import { calls, reports, StoredReport } from "@/lib/report/store";
import { isPublicView, isSupabase } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const HOUR = 3600_000, LIMIT = 5, CACHE_MS = 10 * 60_000;

const SYSTEM = `당신은 학원 사업 플래닝팀의 경영 보고서 초안 작성자입니다.
- 사용자가 준 JSON에 있는 숫자만 사용합니다. 계산하거나 반올림하거나 새 숫자를 만들지 않습니다.
- JSON에 없는 사실(원인, 이벤트)은 단정하지 않고 "가설"이라고 표시합니다.
- 이 데이터는 가상 데이터입니다. 첫 줄에 그 사실을 한 문장으로 밝힙니다.
- 한국어, 경영진 보고 문체, 마크다운. 다음 5개 섹션 제목을 그대로 씁니다:
  ## 핵심 요약 (3줄)
  ## 매출·이익
  ## 재원생
  ## 주의 캠퍼스와 원인 가설
  ## 다음 달 액션 제안`;

const COLS = "id, ym, content_md, model, numbers_verified, created_at";

export async function GET() {
  if (!isSupabase() || isPublicView()) return NextResponse.json({ reports: [...reports].reverse() });
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const { data } = await sb.from("ai_reports").select(COLS).order("created_at", { ascending: false }).limit(20);
  return NextResponse.json({ reports: data ?? [] });
}

export async function POST(req: Request) {
  // DB 모드: 미들웨어에만 의존하지 않고 여기서도 로그인을 확인한다 (401). 로컬 모드는 로그인 없음.
  let userId: string | null = null;
  if (isSupabase() && !isPublicView()) {
    const { data: { user } } = await (await supabaseServer()).auth.getUser();
    if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    userId = user.id;
  }
  const { ym } = (await req.json().catch(() => ({}))) as { ym?: string };
  const ds = await getDataset();
  if (!ym || !ds.actualMonths.includes(ym)) return NextResponse.json({ error: "잘못된 월입니다." }, { status: 400 });

  const now = Date.now();
  const admin = userId ? supabaseAdmin() : null;
  let cached: StoredReport | undefined;
  if (admin) {
    const { data } = await admin.from("ai_reports").select(COLS).eq("ym", ym).eq("numbers_verified", true)
      .gte("created_at", new Date(now - CACHE_MS).toISOString()).order("created_at", { ascending: false }).limit(1);
    cached = data?.[0] as StoredReport | undefined;
  } else cached = reports.find((r) => r.ym === ym && now - new Date(r.created_at).getTime() < CACHE_MS && r.numbers_verified);
  if (cached) return NextResponse.json({ report: cached, cached: true });
  let used: number;
  if (admin) {
    const { count } = await admin.from("report_calls").select("id", { count: "exact", head: true }).eq("user_id", userId!)
      .gte("created_at", new Date(now - HOUR).toISOString());
    used = count ?? 0;
  } else { while (calls.length && now - calls[0] > HOUR) calls.shift(); used = calls.length; }
  if (used >= LIMIT) return NextResponse.json({ error: "시간당 5회 제한을 초과했습니다. 잠시 후 다시 시도하세요." }, { status: 429 });

  const input = buildInput(ds, ym);
  const key = isPublicView() ? undefined : process.env.ANTHROPIC_API_KEY; // 공개 열람에서는 AI 호출(비용) 없이 템플릿만
  let md: string, model: string, verified: boolean;
  if (!key) {
    md = templateReport(input); model = "local-template (AI 미사용)"; verified = verifyNumbers(md, input).ok;
  } else {
    model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";
    const client = new Anthropic({ apiKey: key, timeout: 30_000 });
    const ask = async () => {
      const res = await client.messages.create({ model, max_tokens: 1500, system: SYSTEM,
        messages: [{ role: "user", content: `다음 JSON은 ${ym} 월마감 숫자입니다. 보고서 초안을 작성하세요.\n${JSON.stringify(input)}` }] });
      return res.content.map((c) => (c.type === "text" ? c.text : "")).join("");
    };
    try {
      md = await ask(); let v = verifyNumbers(md, input);
      if (!v.ok) { md = await ask(); v = verifyNumbers(md, input); }
      verified = v.ok;
    } catch (e) {
      return NextResponse.json({ error: `생성에 실패했습니다: ${(e as Error).message}` }, { status: 502 });
    }
  }
  let report: StoredReport = { id: crypto.randomUUID(), ym, content_md: md, model, numbers_verified: verified, created_at: new Date().toISOString() };
  if (admin) {
    await admin.from("report_calls").insert({ user_id: userId });
    const { data, error } = await admin.from("ai_reports").insert({ ym, content_md: md, model, created_by: userId, input_json: input, numbers_verified: verified }).select(COLS).single();
    if (error) return NextResponse.json({ error: `저장에 실패했습니다: ${error.message}` }, { status: 500 });
    report = data as StoredReport;
  } else { calls.push(now); reports.push(report); }
  if (!verified) return NextResponse.json({ error: "숫자 검증에 실패했습니다. 수기 확인이 필요하며 원문은 공개하지 않습니다.", report: { ...report, content_md: "" } }, { status: 422 });
  return NextResponse.json({ report });
}
