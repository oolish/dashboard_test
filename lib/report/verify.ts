// docs/AI_REPORT.md §4: 출력 속 숫자가 입력 JSON 숫자 집합에 있는지 대조
const ALLOWED_CONSTANTS = [95, 110, 4, 2, 5, 12, 3, 1];
export function collectNumbers(v: unknown, out: number[] = []): number[] {
  if (typeof v === "number") out.push(Math.abs(v));
  else if (Array.isArray(v)) v.forEach((x) => collectNumbers(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collectNumbers(x, out));
  return out;
}
export function extractTokens(md: string): number[] {
  const cleaned = md
    .replace(/\d{4}-\d{2}/g, " ")          // 2026-10
    .replace(/\d{1,2}월/g, " ")             // 10월
    .replace(/\bR\d\b/g, " ")               // 규칙 ID
    .replace(/[①②③④⑤]/g, " ")
    .replace(/^#+\s.*$/gm, (h) => h.replace(/\d+/g, " ")); // 제목 속 숫자(3줄 등)
  return (cleaned.match(/\d[\d,]*\.?\d*/g) ?? []).map((t) => Number(t.replace(/,/g, ""))).filter((n) => !Number.isNaN(n));
}
export function verifyNumbers(md: string, input: unknown) {
  const allowed = collectNumbers(input);
  const bad = extractTokens(md).filter((n) => !ALLOWED_CONSTANTS.includes(n) && !allowed.some((a) => Math.abs(a - n) < 1e-6));
  return { ok: bad.length === 0, bad };
}
