import { describe, expect, it } from "vitest";
import { generate } from "@/lib/seed/generate";
import { validate } from "@/lib/seed/validate";
describe("seed", () => {
  it("같은 시드는 같은 결과", () => {
    expect(JSON.stringify(generate().pl.slice(0, 50))).toBe(JSON.stringify(generate().pl.slice(0, 50)));
  });
  it("DATA_SPEC §7 검증을 모두 통과", () => {
    const failed = validate(generate()).filter((c) => !c.pass);
    expect(failed.map((c) => `${c.name}: ${c.detail}`)).toEqual([]);
  });
});
