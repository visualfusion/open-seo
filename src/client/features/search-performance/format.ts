import { getCurrentLocale, type Locale } from "@/client/lib/i18n";

const numberFormats: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-US"),
  de: new Intl.NumberFormat("de-DE"),
};

export function formatCount(
  value: number,
  locale: Locale = getCurrentLocale(),
): string {
  return numberFormats[locale].format(Math.round(value));
}

export function formatCtr(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatPosition(value: number): string {
  return value.toFixed(1);
}
