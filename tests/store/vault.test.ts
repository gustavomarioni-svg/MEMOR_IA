import { describe, expect, it } from "vitest";
import {
  createZip,
  parseVaultFromZip,
  readZip,
  serializeVaultToZip,
  type Memory,
} from "@/store";

describe("ZIP y respaldo del baúl", () => {
  it("crea y lee archivos ZIP con nombres UTF-8 y datos binarios exactos", () => {
    const textBytes = new TextEncoder().encode("Recuerdo en Córdoba, año 2002");
    const binaryBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]);

    const archive = createZip([
      { name: "notas/añoranza.txt", data: textBytes },
      { name: "photos/foto-1.jpg", data: binaryBytes },
    ]);

    const entries = readZip(archive);
    expect(entries).toHaveLength(2);
    expect(entries[0]?.name).toBe("notas/añoranza.txt");
    expect(entries[0]?.data).toEqual(textBytes);
    expect(entries[1]?.name).toBe("photos/foto-1.jpg");
    expect(entries[1]?.data).toEqual(binaryBytes);
  });

  it("detecta corrupción de datos mediante CRC-32", () => {
    const archive = createZip([
      { name: "test.txt", data: new TextEncoder().encode("hola mundo") },
    ]);
    // Alterar un byte dentro del contenido del archivo
    archive[40] = (archive[40] ?? 0) ^ 0xff;
    expect(() => readZip(archive)).toThrow("ZIP_CRC_MISMATCH");
  });

  it("exportar y volver a importar restaura el baúl idéntico", async () => {
    const photoBytes = new Uint8Array([0xff, 0xd8, 0xaa, 0xbb, 0xcc, 0xdd]);
    const thumbBytes = new Uint8Array([0xff, 0xd8, 0x11, 0x22]);

    const original: Memory[] = [
      {
        id: "mem-mendoza-2002",
        createdAt: "2026-11-21T10:00:00.000Z",
        photo: new Blob([photoBytes], { type: "image/jpeg" }),
        thumb: new Blob([thumbBytes], { type: "image/jpeg" }),
        people: ["Luci", "mi hermano Jorge"],
        place: "Mendoza",
        date: { year: 2002, approx: true },
        note: "Viaje de verano por la cordillera.",
        tags: ["viaje", "familia"],
        favorite: true,
        addedBy: "familiar",
      },
      {
        id: "mem-cumple-1995",
        createdAt: "2026-11-21T11:00:00.000Z",
        photo: new Blob([photoBytes], { type: "image/jpeg" }),
        thumb: new Blob([thumbBytes], { type: "image/jpeg" }),
        people: ["María"],
        place: "Rosario",
        date: { year: 1995, approx: false },
        tags: ["cumpleaños"],
        favorite: false,
        addedBy: "persona",
      },
    ];

    const zipBytes = await serializeVaultToZip(original);
    const restored = parseVaultFromZip(zipBytes);

    expect(restored).toHaveLength(2);
    expect(restored[0]?.id).toBe("mem-mendoza-2002");
    expect(restored[0]?.people).toEqual(["Luci", "mi hermano Jorge"]);
    expect(restored[0]?.place).toBe("Mendoza");
    expect(restored[0]?.date).toEqual({ year: 2002, approx: true });
    expect(restored[0]?.note).toBe("Viaje de verano por la cordillera.");
    expect(restored[0]?.tags).toEqual(["viaje", "familia"]);
    expect(restored[0]?.favorite).toBe(true);
    expect(restored[0]?.addedBy).toBe("familiar");

    const restoredPhoto = new Uint8Array(await restored[0]!.photo.arrayBuffer());
    const restoredThumb = new Uint8Array(await restored[0]!.thumb.arrayBuffer());
    expect(restoredPhoto).toEqual(photoBytes);
    expect(restoredThumb).toEqual(thumbBytes);

    expect(restored[1]?.id).toBe("mem-cumple-1995");
    expect(restored[1]?.addedBy).toBe("persona");
  });
});

