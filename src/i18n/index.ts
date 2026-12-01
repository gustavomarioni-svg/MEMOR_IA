import esAR from "./es-AR.json";

export type Locale = "es-AR";

type Messages = typeof esAR;

const catalogs: Record<Locale, Messages> = {
  "es-AR": esAR,
};

type NestedKeyOf<T> = {
  [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? `${K}.${NestedKeyOf<T[K]>}`
    : K;
}[keyof T & string];

export type TranslationKey = NestedKeyOf<Messages>;

export function t(
  key: TranslationKey,
  params?: Record<string, string | number>,
  locale: Locale = "es-AR",
): string {
  const catalog = catalogs[locale] ?? catalogs["es-AR"];
  const parts = key.split(".");
  let current: unknown = catalog;

  for (const part of parts) {
    if (typeof current === "object" && current !== null && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }

  if (typeof current !== "string") {
    return key;
  }

  if (!params) {
    return current;
  }

  return current.replace(/\{(\w+)\}/g, (match, paramName: string) => {
    const value = params[paramName];
    return value !== undefined ? String(value) : match;
  });
}

export function getCatalog(locale: Locale = "es-AR"): Messages {
  return catalogs[locale] ?? catalogs["es-AR"];
}

