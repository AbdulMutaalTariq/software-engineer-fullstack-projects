import { en, type Dictionary } from "./en";
import { ar } from "./ar";

export type Locale = "en" | "ar";

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  ar,
};

export const LOCALE_STORAGE_KEY = "royalwing-locale";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}
