import type { CsvValue } from "@/client/lib/csv";
import { getTranslation, type Locale } from "@/client/lib/i18n";
import { getKeywordResearchHeaders } from "@/client/features/keywords/state/keywordControllerActions";
import { fromUsd, type Money } from "@/client/lib/money";
import type { KeywordIntent, SavedKeywordRow } from "@/types/keywords";
import type { GetSavedKeywordsInput } from "@/types/schemas/keywords";

export const SAVED_KEYWORD_PAGE_SIZES = [50, 100, 250] as const;

export function getSavedKeywordExportHeaders() {
  return [
    ...getKeywordResearchHeaders(),
    getTranslation("saved_keywords.optic.tags_col"),
    getTranslation("saved_keywords.optic.fetched_at_col"),
  ];
}

export function savedKeywordExportRow(
  row: SavedKeywordRow,
  money: Money,
): CsvValue[] {
  return [
    row.keyword,
    row.searchVolume ?? "",
    row.cpc == null ? "" : fromUsd(row.cpc, money),
    row.competition ?? "",
    row.keywordDifficulty ?? "",
    row.intent ?? "",
    row.tags.map((tag) => tag.name).join(", "),
    row.fetchedAt ?? "",
  ];
}

type SavedKeywordSort = GetSavedKeywordsInput["sort"];

export function toSavedKeywordSort(
  value: string | undefined,
): SavedKeywordSort {
  if (
    value === "keyword" ||
    value === "searchVolume" ||
    value === "cpc" ||
    value === "competition" ||
    value === "keywordDifficulty" ||
    value === "fetchedAt"
  ) {
    return value;
  }
  return "createdAt";
}

export function toKeywordIntent(value: string | null): KeywordIntent {
  switch (value) {
    case "informational":
    case "commercial":
    case "transactional":
    case "navigational":
      return value;
    default:
      return "unknown";
  }
}

const dayFormatEn = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const dayYearFormatEn = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const dayFormatDe = new Intl.DateTimeFormat("de-DE", {
  month: "short",
  day: "numeric",
});
const dayYearFormatDe = new Intl.DateTimeFormat("de-DE", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Today", "Nov 3", or "Nov 3, 2025" outside this year. */
export function formatFetchedDate(
  value: string,
  now = new Date(),
  locale: Locale = "en",
) {
  const date = new Date(value);
  if (date.toDateString() === now.toDateString()) {
    return getTranslation("saved_keywords.optic.today", locale);
  }
  const dayFormat = locale === "de" ? dayFormatDe : dayFormatEn;
  const dayYearFormat = locale === "de" ? dayYearFormatDe : dayYearFormatEn;
  return date.getFullYear() === now.getFullYear()
    ? dayFormat.format(date)
    : dayYearFormat.format(date);
}
