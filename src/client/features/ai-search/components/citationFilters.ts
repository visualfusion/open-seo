import { sortBy } from "remeda";
import {
  fmtCompact,
  rangeText,
  type GridSort,
} from "@/client/components/optic";
import { getTranslation } from "@/client/lib/i18n";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import type {
  CitationTab,
  QueriesFilterValues,
  TopPagesFilterValues,
} from "@/client/features/ai-search/brandLookupFilterTypes";

/**
 * The citations panel's filter plumbing: both tabs edit one draft shape, which
 * maps to and from each tab's stored filters, and shows as chips once applied.
 */

/** Both tabs' filters in one shape: words, platform, and a number range. */
export type CitationDraft = {
  include: string;
  exclude: string;
  platform: string;
  min: string;
  max: string;
};

export const EMPTY_DRAFT: CitationDraft = {
  include: "",
  exclude: "",
  platform: "",
  min: "",
  max: "",
};

export type RangeSpec = {
  title: string;
  stops: number[];
  presets: { label: string; min: string; max: string }[];
};

export type CitationNoun = { one: string; many: string; title: string };

export function getNoun(
  tab: CitationTab,
  t: (key: string) => string = getTranslation,
): CitationNoun {
  return tab === "pages"
    ? {
        one: t("brand_lookup.details.noun_page_one"),
        many: t("brand_lookup.details.noun_page_many"),
        title: t("brand_lookup.details.noun_pages_title"),
      }
    : {
        one: t("brand_lookup.details.noun_prompt_one"),
        many: t("brand_lookup.details.noun_prompt_many"),
        title: t("brand_lookup.details.noun_prompts_title"),
      };
}

export function getRange(
  tab: CitationTab,
  t: (key: string) => string = getTranslation,
): RangeSpec {
  return tab === "pages"
    ? {
        title: t("brand_lookup.details.range_mentions"),
        stops: [0, 10, 25, 50, 100, 250, 500, 1000, 5000],
        presets: [
          { label: "50+", min: "50", max: "" },
          { label: "100+", min: "100", max: "" },
          { label: "500+", min: "500", max: "" },
        ],
      }
    : {
        title: t("brand_lookup.details.range_ai_search_volume"),
        stops: [0, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000],
        presets: [
          { label: "1K+", min: "1000", max: "" },
          { label: "10K+", min: "10000", max: "" },
          { label: "100K+", min: "100000", max: "" },
        ],
      };
}

export function getPlaceholders(
  tab: CitationTab,
  t: (key: string) => string = getTranslation,
): { include: string; exclude: string } {
  return tab === "pages"
    ? {
        include: t("brand_lookup.details.pages_include_placeholder"),
        exclude: t("brand_lookup.details.pages_exclude_placeholder"),
      }
    : {
        include: t("brand_lookup.details.pricing_reviews"),
        exclude: t("brand_lookup.details.login_download"),
      };
}

export const toPages = (draft: CitationDraft): TopPagesFilterValues => ({
  include: draft.include,
  exclude: draft.exclude,
  platform: draft.platform,
  minMentions: draft.min,
  maxMentions: draft.max,
});
export const toQueries = (draft: CitationDraft): QueriesFilterValues => ({
  include: draft.include,
  exclude: draft.exclude,
  platform: draft.platform,
  minVolume: draft.min,
  maxVolume: draft.max,
});
export const pagesDraft = (values: TopPagesFilterValues): CitationDraft => ({
  include: values.include,
  exclude: values.exclude,
  platform: values.platform,
  min: values.minMentions,
  max: values.maxMentions,
});
export const queriesDraft = (values: QueriesFilterValues): CitationDraft => ({
  include: values.include,
  exclude: values.exclude,
  platform: values.platform,
  min: values.minVolume,
  max: values.maxVolume,
});

/** Sorted by a number, rows without one last in either direction. */
export function sortRows<T>(
  rows: T[],
  sort: GridSort,
  value: (row: T) => number | null,
) {
  return sortBy(
    rows,
    [(row) => (value(row) == null ? 1 : 0), "asc"],
    [(row) => value(row) ?? 0, sort.dir],
  );
}

export type Chip = {
  key: keyof CitationDraft | "range";
  name: string;
  value: string;
};

export function chips(
  tab: CitationTab,
  draft: CitationDraft,
  t: (key: string) => string = getTranslation,
): Chip[] {
  const out: Chip[] = [];
  if (draft.include.trim())
    out.push({
      key: "include",
      name: t("brand_lookup.details.chip_includes"),
      value: draft.include,
    });
  if (draft.exclude.trim())
    out.push({
      key: "exclude",
      name: t("brand_lookup.details.chip_excludes"),
      value: draft.exclude,
    });
  if (draft.platform)
    out.push({
      key: "platform",
      name: t("brand_lookup.citations.col_platform"),
      value: formatPlatformLabel(
        draft.platform === "google" ? "google" : "chat_gpt",
      ),
    });
  const range = rangeText(draft.min, draft.max, (n) => fmtCompact(n));
  if (range)
    out.push({
      key: "range",
      name:
        tab === "pages"
          ? t("brand_lookup.details.chip_mentions")
          : t("brand_lookup.details.chip_volume"),
      value: range,
    });
  return out;
}
