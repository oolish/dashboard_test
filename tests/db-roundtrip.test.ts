import { describe, expect, it } from "vitest";
import { generate } from "@/lib/seed/generate";
import { tableRows } from "@/lib/seed/rows";
import { loadFromSupabase } from "@/lib/supabase/load";
import { validate } from "@/lib/seed/validate";
import type { SupabaseClient } from "@supabase/supabase-js";

// Supabase 클라이언트 모의: 적재할 행을 그대로 돌려준다 (페이지네이션 포함).
function fake(rows: Record<string, object[]>) {
  return {
    from: (t: string) => ({
      select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
        const list = rows[t] ?? [];
        if (opts?.head) return Promise.resolve({ count: list.length, error: null });
        return { range: async (a: number, b: number) => ({ data: list.slice(a, b + 1), error: null }) };
      },
    }),
  } as unknown as SupabaseClient;
}
describe("DB 왕복 (적재 → 복원)", () => {
  it("DB에서 복원한 데이터가 검증을 모두 통과한다", async () => {
    const src = generate();
    const loaded = await loadFromSupabase(fake(tableRows(src)));
    expect(loaded.pl.length).toBe(src.pl.length);
    expect(loaded.budget.length).toBe(src.budget.length);
    expect(validate(loaded).filter((c) => !c.pass)).toEqual([]);
  });
});
