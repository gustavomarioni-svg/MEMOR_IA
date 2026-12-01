import { describe, expect, it } from "vitest";
import { computeCoverCropLoss, computePhotoObjectFit } from "@/lib/photoFit";

describe("Regla de encuadre de fotos (sección 2.2)", () => {
  it("usa cover cuando el recorte es menor al 12 %", () => {
    // Marco 342x250 (ratio 1.368) con foto 4:3 (ratio 1.333) -> pérdida ~2.5%
    const loss = computeCoverCropLoss(1200, 900, 342, 250);
    expect(loss).toBeLessThan(0.12);
    expect(computePhotoObjectFit(1200, 900, 342, 250)).toBe("cover");
  });

  it("usa contain cuando el recorte es 12 % o mayor para no recortar caras", () => {
    // Foto vertical 3:4 (900x1200) en marco horizontal 342x250 -> pérdida ~45%
    const verticalLoss = computeCoverCropLoss(900, 1200, 342, 250);
    expect(verticalLoss).toBeGreaterThanOrEqual(0.12);
    expect(computePhotoObjectFit(900, 1200, 342, 250)).toBe("contain");

    // Foto panorámica 16:9 (1600x900) en marco 342x250 -> pérdida ~23%
    expect(computePhotoObjectFit(1600, 900, 342, 250)).toBe("contain");
  });

  it("devuelve contain ante dimensiones inválidas", () => {
    expect(computePhotoObjectFit(0, 100, 342, 250)).toBe("contain");
  });
});
