import { createClient } from "@supabase/supabase-js";
import { generate } from "../lib/seed/generate";
import { tableRows } from "../lib/seed/rows";
import { validate } from "../lib/seed/validate";
import { loadAnchors } from "../lib/anchors";

try { process.loadEnvFile(".env.local"); } catch { /* .env.local 없으면 건너뜀 */ }

const ds = generate();
const checks = validate(ds);
console.log(`캠퍼스 ${ds.campuses.length} · PL ${ds.pl.length}행 · 예산 ${ds.budget.length}행 · 재원생 ${ds.enr.length}행 · 프로그램 ${ds.prog.length}행\n`);
for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"} [${c.group}] ${c.name} — ${c.detail}`);
const failed = checks.filter((c) => !c.pass);
if (failed.length) { console.error(`\n검증 실패 ${failed.length}건. DB에 적재하지 않습니다.`); process.exit(1); }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.log("\nSupabase 환경변수 없음: DB 적재는 건너뜀 (로컬 모드는 메모리 데이터 사용)"); process.exit(0); }
if (process.argv.includes("--dry")) { console.log("\n--dry: 검증만 수행"); process.exit(0); }

const sb = createClient(url, key, { auth: { persistSession: false } });
async function put(table: string, rows: object[], onConflict?: string) {
  for (let i = 0; i < rows.length; i += 500) {
    const q = sb.from(table);
    const { error } = onConflict ? await q.upsert(rows.slice(i, i + 500), { onConflict }) : await q.insert(rows.slice(i, i + 500));
    if (error) { console.error(`${table}: ${error.message}`); process.exit(1); }
  }
  console.log(`적재 ${table}: ${rows.length}행`);
}
async function clear(table: string, col: string) {
  const { error } = await sb.from(table).delete().neq(col, "__none__");
  if (error) { console.error(`${table} 삭제 실패: ${error.message}`); process.exit(1); }
}
(async () => {
  const anchors = loadAnchors();
  // 순서: 마스터 → 팩트 (팩트는 전체 교체)
  const t = tableRows(ds);
  await put("dim_campus", t.dim_campus, "campus_id");
  await put("dim_program", t.dim_program, "program_id");
  for (const name of ["fact_pl", "fact_budget", "fact_enrollment", "fact_program_revenue"]) await clear(name, "campus_id");
  await put("fact_pl", t.fact_pl);
  await put("fact_budget", t.fact_budget);
  await put("fact_enrollment", t.fact_enrollment);
  await put("fact_program_revenue", t.fact_program_revenue);
  await put("ref_anchor", anchors.map((a) => ({
    anchor_id: a.anchor_id, scope: a.scope, metric: a.metric, period: a.period, value: Number.isFinite(Number(a.value)) ? Number(a.value) : null, unit: a.unit, basis: a.basis,
    source: a.source, note: a.note, source_grade: a.source_grade, source_url: a.source_url || null, verified_at: a.verified_at || null, used_in_validation: a.used_in_validation === "Y",
  })), "anchor_id");
  console.log("\nSupabase 적재 완료");
})();
