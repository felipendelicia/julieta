import { describe, it, expect } from "vitest";
import { slugify } from "@/lib/slugify";

describe("slugify", () => {
  it("baja a minúsculas y separa con guiones", () => {
    expect(slugify("Tarta de Manzana")).toBe("tarta-de-manzana");
  });
  it("quita acentos y ñ", () => {
    expect(slugify("Ñoquis con Créma")).toBe("noquis-con-crema");
  });
  it("colapsa espacios y símbolos", () => {
    expect(slugify("  Pollo   al   horno!! ")).toBe("pollo-al-horno");
  });
  it("recorta guiones sobrantes en los bordes", () => {
    expect(slugify("--Pan & Pizza--")).toBe("pan-pizza");
  });
  it("devuelve string vacío para entrada vacía", () => {
    expect(slugify("   ")).toBe("");
  });
});
