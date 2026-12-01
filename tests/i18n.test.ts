import { describe, expect, it } from "vitest";
import { getCatalog, t } from "@/i18n";

const FORBIDDEN_CLINICAL_TERMS = [
  "terapia",
  "tratamiento",
  "diagnóstico",
  "diagnostico",
  "detección",
  "deteccion",
  "deterioro",
  "síntoma",
  "sintoma",
];

// Excepción explícita: el aviso legal obligatorio de la sección 4 niega ser tratamiento/diagnóstico
const ALLOWED_DISCLAIMER_KEYS = new Set(["about.disclaimer"]);

function collectEntries(
  obj: unknown,
  prefix = "",
): Array<{ key: string; value: string }> {
  if (typeof obj === "string") return [{ key: prefix, value: obj }];
  if (typeof obj === "object" && obj !== null) {
    return Object.entries(obj).flatMap(([k, v]) =>
      collectEntries(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [];
}

describe("i18n (es-AR)", () => {
  it("resuelve claves simples e interpolaciones", () => {
    expect(t("home.startButton")).toBe("Empezar");
    expect(t("home.greeting", { name: "María" })).toBe("¡Hola, María!");
    expect(t("home.streakTitle", { days: 4 })).toBe("Racha de 4 días");
  });

  it("no contiene terminología clínica prohibida en ninguna cadena de interfaz", () => {
    const allEntries = collectEntries(getCatalog("es-AR"));
    expect(allEntries.length).toBeGreaterThan(20);

    for (const { key, value } of allEntries) {
      if (ALLOWED_DISCLAIMER_KEYS.has(key)) continue;
      const normalized = value.toLowerCase();
      for (const term of FORBIDDEN_CLINICAL_TERMS) {
        expect(
          normalized,
          `Término prohibido "${term}" en ${key} ("${value}")`,
        ).not.toContain(term);
      }
    }
  });
});
