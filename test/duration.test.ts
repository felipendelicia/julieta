import { describe, it, expect } from "vitest";
import { minutesToISO8601 } from "@/lib/seo/duration";

describe("minutesToISO8601", () => {
  it("minutos simples", () => expect(minutesToISO8601(30)).toBe("PT30M"));
  it("horas exactas", () => expect(minutesToISO8601(120)).toBe("PT2H"));
  it("horas y minutos", () => expect(minutesToISO8601(95)).toBe("PT1H35M"));
  it("cero/invalid → null", () => {
    expect(minutesToISO8601(0)).toBeNull();
    expect(minutesToISO8601(null)).toBeNull();
    expect(minutesToISO8601(-5)).toBeNull();
  });
});
