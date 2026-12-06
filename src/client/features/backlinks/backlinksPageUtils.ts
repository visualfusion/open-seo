import { getCurrentLocale, getTranslation } from "@/client/lib/i18n";

export function formatRelativeTimestamp(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return getTranslation("backlinks.optic.recently");
  }
  const locale = getCurrentLocale() === "de" ? "de-DE" : "en-US";
  return parsed.toLocaleString(locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
