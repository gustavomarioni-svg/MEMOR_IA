import { describe, expect, it } from "vitest";
import {
  computeUpdatedProgress,
  DEFAULT_PROGRESS,
  type Progress,
} from "@/store";

describe("Progreso: rachas semanales y niveles 1-10", () => {
  it("inicia la racha en 1 y marca el día correcto de la semana", () => {
    // 2026-11-21 es sábado (índice 5 en L=0..D=6)
    const saturday = new Date(2026, 10, 21, 10, 0, 0);
    const next = computeUpdatedProgress(
      DEFAULT_PROGRESS,
      { goodParticipation: true, frustrated: false, stoppedByGuardian: false },
      saturday,
    );

    expect(next.streakDays).toBe(1);
    expect(next.week[5]).toBe(true);
    expect(next.lastSessionDate).toBe("2026-11-21");
  });

  it("incrementa la racha en días consecutivos y reinicia la barra al comenzar un nuevo lunes", () => {
    const sunday = new Date(2026, 10, 22, 10, 0, 0);
    const monday = new Date(2026, 10, 23, 10, 0, 0);

    const afterSunday = computeUpdatedProgress(
      {
        ...DEFAULT_PROGRESS,
        streakDays: 3,
        week: [false, false, false, true, true, true, false],
        lastSessionDate: "2026-11-21",
      },
      { goodParticipation: true, frustrated: false, stoppedByGuardian: false },
      sunday,
    );
    expect(afterSunday.streakDays).toBe(4);
    expect(afterSunday.week[6]).toBe(true);

    const afterMonday = computeUpdatedProgress(
      afterSunday,
      { goodParticipation: true, frustrated: false, stoppedByGuardian: false },
      monday,
    );
    expect(afterMonday.streakDays).toBe(5);
    expect(afterMonday.week).toEqual([true, false, false, false, false, false, false]);
  });

  it("sube de nivel tras 3 sesiones seguidas con buena participación", () => {
    let state: Progress = { ...DEFAULT_PROGRESS, level: 2 };
    for (let i = 0; i < 3; i++) {
      state = computeUpdatedProgress(
        state,
        { goodParticipation: true, frustrated: false, stoppedByGuardian: false },
        new Date(2026, 10, 18 + i, 10, 0, 0),
      );
    }
    expect(state.level).toBe(3);
  });

  it("baja de nivel ante pausa del Guardián o 2 sesiones con frustración, sin bajar de 1", () => {
    const afterGuardian = computeUpdatedProgress(
      { ...DEFAULT_PROGRESS, level: 4 },
      { goodParticipation: false, frustrated: false, stoppedByGuardian: true },
      new Date(2026, 10, 21, 10, 0, 0),
    );
    expect(afterGuardian.level).toBe(3);

    const afterFrust1 = computeUpdatedProgress(
      afterGuardian,
      { goodParticipation: false, frustrated: true, stoppedByGuardian: false },
      new Date(2026, 10, 22, 10, 0, 0),
    );
    expect(afterFrust1.level).toBe(3);

    const afterFrust2 = computeUpdatedProgress(
      afterFrust1,
      { goodParticipation: false, frustrated: true, stoppedByGuardian: false },
      new Date(2026, 10, 23, 10, 0, 0),
    );
    expect(afterFrust2.level).toBe(2);
  });
});

