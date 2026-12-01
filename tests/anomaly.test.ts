import { describe, expect, it } from "vitest";
import { generate } from "@/lib/seed/generate";
import { detectAlerts } from "@/lib/anomaly";
const ds = generate();
const ids = (ym: string) => Object.fromEntries(detectAlerts(ds, ym).map((a) => [a.campusId, a.rules.map((r) => r.id)]));
describe("이상치 규칙", () => {
  it("2025-01~2026-02에는 알림이 없다", () => {
    for (const ym of ds.actualMonths.filter((m) => m <= "2026-02")) expect(detectAlerts(ds, ym)).toEqual([]);
  });
  it("2026-10 기본 월: 중계A, 마포, 위례", () => {
    const r = ids("2026-10");
    expect(Object.keys(r).sort()).toEqual(["JUNGGYE_A", "MAPO", "WIRYE"]);
    expect(r.WIRYE).toEqual(["R4"]);
    expect(detectAlerts(ds, "2026-10")[0].severity).toBe("심각");
  });
  it("2026-07 대치A는 초과 달성 정보", () => { expect(ids("2026-07").DAECHI_A).toEqual(["R5"]); });
  it("위례는 램프업 라벨", () => { expect(detectAlerts(ds, "2026-10").find((a) => a.campusId === "WIRYE")!.ramp).toBe(true); });
});
