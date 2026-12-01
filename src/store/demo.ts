import { addMemory, listMemories, saveProgress, saveSettings } from "./vault";

interface DemoMemorySeed {
  src: string;
  people: string[];
  place: string;
  year: number;
  note: string;
  tags: string[];
  favorite: boolean;
}

const DEMO_SEEDS: DemoMemorySeed[] = [
  {
    src: "/demo/atardecer-rio.svg",
    people: ["Luci", "mi hermano Jorge"],
    place: "Colonia",
    year: 2022,
    note: "Fuimos a cenar frente al agua. El cielo se puso todo dorado.",
    tags: ["Atardecer", "De vacaciones"],
    favorite: true,
  },
  {
    src: "/demo/nieve-cordillera.svg",
    people: ["Elena", "Carlos"],
    place: "Bariloche",
    year: 2016,
    note: "Un día de sol en la nieve.",
    tags: ["La nieve", "Viaje"],
    favorite: false,
  },
  {
    src: "/demo/mirador-sierras.svg",
    people: ["Sofía"],
    place: "Córdoba",
    year: 2019,
    note: "Caminata de tarde por el mirador de las sierras.",
    tags: ["El mirador", "De viaje"],
    favorite: false,
  },
  {
    src: "/demo/dia-de-pesca.svg",
    people: ["Alberto"],
    place: "Paraná",
    year: 2014,
    note: "Tarde tranquila de pesca en el río con mates.",
    tags: ["Día de pesca", "Con un amigo"],
    favorite: false,
  },
];

async function fetchAsBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`DEMO_ASSET_FETCH_FAILED:${url}`);
  }
  return res.blob();
}

/**
 * Carga 4 recuerdos de demostración marcados con isDemo: true
 * (borrables con un toque). Nunca usa fotos reales de personas.
 */
export async function seedDemoVault(displayName = "María"): Promise<number> {
  const existing = await listMemories();
  const alreadyHasDemo = existing.some((m) => m.isDemo);

  await saveSettings({
    displayName,
    onboardingCompleted: true,
  });

  if (alreadyHasDemo) {
    return existing.filter((m) => m.isDemo).length;
  }

  let created = 0;
  for (const seed of DEMO_SEEDS) {
    const blob = await fetchAsBlob(seed.src);
    await addMemory({
      photo: blob,
      thumb: blob,
      people: seed.people,
      place: seed.place,
      date: { year: seed.year, approx: true },
      note: seed.note,
      tags: seed.tags,
      favorite: seed.favorite,
      addedBy: "familiar",
      isDemo: true,
    });
    created += 1;
  }

  await saveProgress({
    level: 3,
    streakDays: 4,
    week: [true, true, true, true, false, false, false],
  });

  return created;
}
