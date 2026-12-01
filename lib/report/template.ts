import type { ReportInput } from "@/lib/report/input";
// ANTHROPIC_API_KEY가 없을 때 쓰는 로컬 템플릿 초안. AI가 아니며 입력 JSON 숫자만 사용한다.
export function templateReport(i: ReportInput): string {
  const b = i.brand, y = i.ytd;
  const lines: string[] = [];
  lines.push(`> 이 보고서는 가상 데이터 기반이며, API 키가 없어 **로컬 템플릿**으로 만든 초안입니다 (AI 미사용).`, "");
  lines.push("## 핵심 요약 (3줄)");
  lines.push(`- ${i.ym} 매출은 ${b.revenue_eok}억원으로 매출 목표 ${b.revenue_budget_eok}억원 대비 ${b.achievement_pct}%입니다.`);
  lines.push(`- 영업이익률은 ${b.op_margin_pct}%이고, 월말 재원생은 ${b.students_end}명입니다.`);
  lines.push(`- 규칙 기반 이상치는 ${i.anomalies.length}건입니다.`, "");
  lines.push("## 매출·이익");
  lines.push(`- 매출 ${b.revenue_eok}억원, 매출 목표 달성률 ${b.achievement_pct}%${b.revenue_yoy_pct != null ? `, 전년 동월 대비 ${b.revenue_yoy_pct}%` : ""}.`);
  lines.push(`- 연초 누계 매출 ${y.revenue_eok}억원, 누계 달성률 ${y.achievement_pct}%, 누계 영업이익률 ${y.op_margin_pct}%.`);
  lines.push(`- 강사인건비율 ${b.instructor_ratio_pct}%, 객단가 ${b.arpu_manwon}만원.`, "");
  lines.push("## 재원생");
  lines.push(`- 월말 ${b.students_end}명${b.students_yoy != null ? `, 전년 동월 대비 ${b.students_yoy}명 증가` : ""}, 당월 퇴원율 ${b.withdrawal_rate_pct}%.`, "");
  lines.push("## 주의 캠퍼스와 원인 가설");
  if (!i.anomalies.length) lines.push("- 이번 달 규칙에 걸린 캠퍼스가 없습니다.");
  for (const a of i.anomalies) {
    const f = a.facts; const parts: string[] = [];
    if (a.rules.some((r) => r === "R1" || r === "R5") && f.achievement_pct != null) parts.push(`달성률 ${f.achievement_pct}%`);
    if (a.rules.some((r) => r === "R2" || r === "R6") && f.withdrawal_rate_pct != null) parts.push(`퇴원율 ${f.withdrawal_rate_pct}%`);
    if (a.rules.includes("R3") && f.instructor_ratio_pct != null) parts.push(`강사인건비율 ${f.instructor_ratio_pct}%`);
    if (a.rules.includes("R4") && f.op_margin_pct != null) parts.push(`영업이익률 ${f.op_margin_pct}%`);
    lines.push(`- **${a.campus}** (${a.severity}): ${parts.join(", ")}. 원인은 가설이며 현업 확인이 필요합니다.`);
  }
  lines.push("", "## 다음 달 액션 제안");
  lines.push("- 규칙에 걸린 캠퍼스의 원인(강사 이탈, 선채용, 램프업 진척)을 현업과 확인합니다.", "- 예산 대비 차이가 큰 캠퍼스는 다음 달 예산 재검토 여부를 판단합니다.");
  return lines.join("\n");
}
