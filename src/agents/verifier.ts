import { VERIFIER_SYSTEM_PROMPT } from "./prompts";
import type { Agent, AgentContext, VerifierInput, VerifierOutput } from "./types";

export function normalizeSpanish(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const FORBIDDEN_CLINICAL_TERMS = [
  "terapia",
  "tratamiento",
  "diagnostico",
  "deterioro",
  "sintoma",
  "alzheimer",
  "demencia",
  "screening",
  "evaluacion cognitiva",
];

const SPANISH_MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const DECADE_WORDS = [
  "cincuenta",
  "sesenta",
  "setenta",
  "ochenta",
  "noventa",
];

const KINSHIP_REGEX =
  /\b(?:tu|tus|su|sus)\s+(herman[oa]s?|hij[oa]s?|niet[oa]s?|espos[oa]|marido|mujer|mama|madre|papa|padre|abuel[oa]s?|prim[oa]s?|ti[oa]s?|sobrin[oa]s?|cunad[oa]s?|suegr[oa]s?|yerno|nuera|novi[oa]|amig[oa]s?|vecin[oa]s?|perr[oa]|gat[oa])\b/g;

const VISUAL_CLAIM_PATTERNS: Array<{ pattern: RegExp; keyword: string }> = [
  { pattern: /\b(?:se ve|estan en|en la)\s+(?:la\s+)?playa\b/i, keyword: "playa" },
  { pattern: /\b(?:se ve|estan en|en la)\s+(?:el\s+)?mar\b/i, keyword: "mar" },
  { pattern: /\b(?:se ve|estan en|en la)\s+(?:la\s+)?montana\b/i, keyword: "montana" },
  { pattern: /\b(?:se ve|hay|en la)\s+(?:la\s+)?nieve\b/i, keyword: "nieve" },
  { pattern: /\b(?:se ve|hay|con una)\s+(?:una\s+)?torta\b/i, keyword: "torta" },
  { pattern: /\b(?:llevas|tenes|usas|con)\s+(?:un|una)?\s*vestido\b/i, keyword: "vestido" },
  { pattern: /\b(?:llevas|tenes|usas|con)\s+(?:un|una)?\s*camisa\b/i, keyword: "camisa" },
  { pattern: /\b(?:llevas|tenes|usas|con)\s+(?:un|una)?\s*sombrero\b/i, keyword: "sombrero" },
  { pattern: /\b(?:llevas|tenes|usas|con)\s+anteojos\b/i, keyword: "anteojos" },
  { pattern: /\b(?:se ve|estan en|en el)\s+(?:el\s+)?jardin\b/i, keyword: "jardin" },
  { pattern: /\b(?:se ve|estan en|en un)\s+(?:un\s+)?auto\b/i, keyword: "auto" },
  { pattern: /\b(?:hacia|hace)\s+(?:mucho\s+)?sol\b/i, keyword: "sol" },
  { pattern: /\besta(?:n|s|bas|ban)\s+sonriendo\b/i, keyword: "sonriendo" },
];

const KNOWN_SENTENCE_START_PROPER_NOUNS = new Set([
  "mendoza",
  "cordoba",
  "rosario",
  "bariloche",
  "salta",
  "tucuman",
  "patagonia",
  "argentina",
  "uruguay",
  "chile",
  "brasil",
  "espana",
  "italia",
  "francia",
  "paris",
  "madrid",
  "roma",
  "europa",
  "buenos",
  "mar",
  "jorge",
  "carlos",
  "maria",
  "ana",
  "juan",
  "pedro",
  "luis",
  "laura",
  "elena",
  "rosa",
  "alberto",
  "roberto",
  "marta",
  "susana",
  "sofia",
  "martin",
  "diego",
  "luci",
  "lucia",
  "pablo",
  "miguel",
  "navidad",
  "pascua",
]);

const ALLOWED_MID_SENTENCE_CAPS = new Set(["memor_ia", "ia"]);

function buildAllowedCorpus(input: VerifierInput): string {
  const parts: string[] = [
    ...input.factSheet.facts.map((f) => f.value),
    ...input.userTurns,
  ];
  return normalizeSpanish(parts.join(" "));
}

function tokenPresentInCorpus(token: string, corpus: string): boolean {
  const clean = normalizeSpanish(token);
  if (!clean) return true;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`).test(corpus);
}

function kinshipStem(word: string): string {
  const norm = normalizeSpanish(word);
  if (norm.startsWith("herman")) return "herman";
  if (norm.startsWith("hij")) return "hij";
  if (norm.startsWith("niet")) return "niet";
  if (norm.startsWith("abuel")) return "abuel";
  if (norm.startsWith("prim")) return "prim";
  if (norm.startsWith("sobrin")) return "sobrin";
  if (norm.startsWith("cunad")) return "cunad";
  if (norm.startsWith("suegr")) return "suegr";
  if (norm.startsWith("espos")) return "espos";
  if (norm.startsWith("amig")) return "amig";
  if (norm.startsWith("vecin")) return "vecin";
  if (norm.startsWith("perr")) return "perr";
  if (norm.startsWith("gat")) return "gat";
  if (norm.startsWith("ti")) return "ti";
  return norm;
}

/**
 * Verificación determinista (primera barrera obligatoria).
 * Rechaza cualquier dato factual (año, fecha, número, nombre propio, lugar,
 * parentesco o detalle visual) que no esté en la hoja de hechos ni en los turnos del usuario.
 */
export function verifyDraftDeterministic(input: VerifierInput): VerifierOutput {
  const draft = input.draft.trim();
  if (!draft) {
    return { status: "rechazado", reason: "Borrador vacío." };
  }

  const normalizedDraft = normalizeSpanish(draft);
  const corpus = buildAllowedCorpus(input);
  const flagged: string[] = [];

  // 0. Términos clínicos prohibidos
  for (const term of FORBIDDEN_CLINICAL_TERMS) {
    if (normalizedDraft.includes(term)) {
      return {
        status: "rechazado",
        reason: `Contiene lenguaje clínico prohibido: "${term}".`,
        flaggedItems: [term],
      };
    }
  }

  // 1. Años de 4 dígitos (1850-2099)
  const years = normalizedDraft.match(/\b(?:18\d{2}|19\d{2}|20\d{2})\b/g) ?? [];
  for (const year of years) {
    if (!tokenPresentInCorpus(year, corpus)) {
      flagged.push(`año:${year}`);
    }
  }

  // 2. Décadas ("los 80", "años 90", "los ochenta")
  const numericDecades =
    normalizedDraft.match(/\b(?:los|anos|decada del)\s+(\d{2})\b/g) ?? [];
  for (const dec of numericDecades) {
    const digits = dec.match(/\d{2}/)?.[0] ?? "";
    if (digits && !corpus.includes(digits)) {
      flagged.push(`decada:${dec}`);
    }
  }
  for (const word of DECADE_WORDS) {
    if (
      new RegExp(`\\b(?:los|anos|decada)\\s+(?:de\\s+los\\s+)?${word}\\b`).test(
        normalizedDraft,
      ) &&
      !corpus.includes(word)
    ) {
      flagged.push(`decada:${word}`);
    }
  }

  // 3. Meses mencionados
  for (const month of SPANISH_MONTHS) {
    if (
      new RegExp(`\\b${month}\\b`).test(normalizedDraft) &&
      !tokenPresentInCorpus(month, corpus)
    ) {
      flagged.push(`mes:${month}`);
    }
  }

  // 4. Otros números factuales (edades, cantidades, días)
  const allNumbers = normalizedDraft.match(/\b\d+\b/g) ?? [];
  for (const num of allNumbers) {
    if (num.length === 4 && /^(18|19|20)\d{2}$/.test(num)) continue;
    if (!tokenPresentInCorpus(num, corpus)) {
      flagged.push(`numero:${num}`);
    }
  }

  // 5. Parentescos afirmados ("tu hermano", "tu hija", etc.)
  for (const match of normalizedDraft.matchAll(KINSHIP_REGEX)) {
    const rawRel = match[1];
    if (!rawRel) continue;
    const stem = kinshipStem(rawRel);
    const hasSupport = new RegExp(`\\b${stem}[a-z]*\\b`).test(corpus);
    if (!hasSupport) {
      flagged.push(`parentesco:${rawRel}`);
    }
  }

  // 6. Nombres propios y lugares (palabras capitalizadas en mitad de oración)
  // Dividimos por separadores de oración conservando el contexto
  const sentences = draft.split(/(?<=[.!?¡¿\n])\s*/).filter(Boolean);
  for (const sentence of sentences) {
    const cleanedSentence = sentence.replace(/^[¡¿"'(\s]+/, "");
    const words = cleanedSentence.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_]+/g) ?? [];
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!word) continue;
      const isCapitalized = /^[A-ZÁÉÍÓÚÜÑ][a-záéíóúüñ]{2,}$/.test(word);
      if (!isCapitalized) continue;

      const normWord = normalizeSpanish(word);
      if (ALLOWED_MID_SENTENCE_CAPS.has(normWord)) continue;

      if (i > 0) {
        if (!tokenPresentInCorpus(normWord, corpus)) {
          flagged.push(`entidad:${word}`);
        }
      } else if (KNOWN_SENTENCE_START_PROPER_NOUNS.has(normWord)) {
        if (!tokenPresentInCorpus(normWord, corpus)) {
          flagged.push(`entidad:${word}`);
        }
      }
    }
  }

  // 7. Descripciones visuales de la foto no respaldadas
  for (const { pattern, keyword } of VISUAL_CLAIM_PATTERNS) {
    if (pattern.test(normalizedDraft) && !corpus.includes(keyword)) {
      flagged.push(`visual:${keyword}`);
    }
  }

  if (flagged.length > 0) {
    return {
      status: "rechazado",
      reason: `El borrador afirma datos sin respaldo en la hoja de hechos: ${flagged.join(", ")}.`,
      flaggedItems: flagged,
    };
  }

  return { status: "ok" };
}

export const verifierAgent: Agent<VerifierInput, VerifierOutput> = {
  name: "verificador",
  async run(input: VerifierInput, ctx: AgentContext): Promise<VerifierOutput> {
    const deterministic = verifyDraftDeterministic(input);

    ctx.log({
      at: ctx.now.toISOString(),
      agent: "verificador",
      action: deterministic.status === "ok" ? "aprobado_reglas" : "rechazado_reglas",
      detail: deterministic.reason ?? "Sin datos inventados detectados.",
    });

    if (deterministic.status === "rechazado" || !input.useModelSecondCheck) {
      return deterministic;
    }

    // Segunda comprobación opcional con el modelo
    try {
      const factsSummary =
        input.factSheet.facts.map((f) => `${f.field}: ${f.value}`).join("\n") ||
        "(sin datos cargados)";
      const userContext = input.userTurns.join("\n") || "(sin turnos previos)";

      const response = await ctx.model.complete({
        system: VERIFIER_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `Hoja de hechos:\n${factsSummary}\n\nDicho por la persona:\n${userContext}\n\nBorrador del Compañero:\n${input.draft}`,
          },
        ],
        maxTokens: 120,
        json: true,
      });

      const parsed = JSON.parse(response.text) as {
        status?: string;
        reason?: string;
      };
      if (parsed.status === "rechazado") {
        ctx.log({
          at: ctx.now.toISOString(),
          agent: "verificador",
          action: "rechazado_modelo",
          detail: parsed.reason ?? "Rechazado en segunda comprobación.",
        });
        return {
          status: "rechazado",
          reason: parsed.reason ?? "Dato sin respaldo detectado en segunda comprobación.",
        };
      }
    } catch {
      // Si el modelo falla en la segunda comprobación, nos quedamos con el resultado determinista
    }

    return deterministic;
  },
};

