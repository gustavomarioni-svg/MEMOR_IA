import { describe, expect, it } from "vitest";
import { buildQuizQuestion, buildYearQuizOptions } from "@/agents";
import type { Memory } from "@/store/types";

function makeMemory(overrides: Partial<Memory>): Memory {
  return {
    id: overrides.id ?? "mem-1",
    createdAt: "2026-11-21T10:00:00Z",
    photo: new Blob(["img"], { type: "image/jpeg" }),
    thumb: new Blob(["thumb"], { type: "image/jpeg" }),
    people: overrides.people ?? ["Luci"],
    place: "place" in overrides ? overrides.place : "Mendoza",
    date: "date" in overrides ? overrides.date : { year: 2002, approx: true },
    note: overrides.note,
    tags: overrides.tags ?? [],
    favorite: Boolean(overrides.favorite),
    addedBy: "familiar",
  };
}

describe("Diseñador de ejercicios y distractores deterministas", () => {
  it("genera 3 opciones lejanas en nivel 1-3, 4 medias en 4-7 y 6 cercanas en 8-10", () => {
    const now = 2026;
    const easy = buildYearQuizOptions(2002, 2, now, "seed-easy");
    expect(easy).toHaveLength(3);
    expect(easy).toContain("2002");
    for (const opt of easy) {
      const y = Number(opt);
      if (y !== 2002) {
        expect(Math.abs(y - 2002)).toBeGreaterThanOrEqual(10);
      }
    }

    const medium = buildYearQuizOptions(2002, 5, now, "seed-med");
    expect(medium).toHaveLength(4);
    expect(medium).toContain("2002");

    const hard = buildYearQuizOptions(2002, 9, now, "seed-hard");
    expect(hard).toHaveLength(6);
    expect(hard).toContain("2002");
    for (const opt of hard) {
      const y = Number(opt);
      if (y !== 2002) {
        expect(Math.abs(y - 2002)).toBeLessThanOrEqual(6);
      }
    }
  });

  it("toma la respuesta correcta siempre de la hoja de hechos y no incluye 'Incorrecto'", () => {
    const m1 = makeMemory({ id: "m1", place: "Mendoza", date: undefined });
    const m2 = makeMemory({ id: "m2", place: "Rosario", date: undefined });
    const q = buildQuizQuestion(m1, [m1, m2], 2, new Date("2026-11-21"));

    expect(q).not.toBeNull();
    expect(q?.type).toBe("place");
    expect(q?.correctAnswer).toBe("Mendoza");
    expect(q?.options).toContain("Mendoza");
    expect(q?.options).toHaveLength(3);
    expect(q?.warmReveal.toLowerCase()).not.toContain("incorrecto");
  });
});
