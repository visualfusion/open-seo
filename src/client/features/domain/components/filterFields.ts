import type {
  KeywordsFilterValues,
  PagesFilterValues,
} from "@/client/features/domain/types";
import type { RangeFilterDef, TextFilter } from "./DomainFilters";

type TranslateFn = (key: string) => string;

/* The filters each table offers, in sheet order. */

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// Top keywords
export function getKeywordTextFilters(
  t: TranslateFn,
): TextFilter<KeywordsFilterValues>[] {
  return [
    {
      key: "include",
      chip: t("keywords.optic.chip_includes"),
      label: t("domain.optic.include_terms"),
      placeholder: t("domain.keywords_tab.include_placeholder"),
    },
    {
      key: "exclude",
      chip: t("keywords.optic.chip_excludes"),
      label: t("domain.optic.exclude_terms"),
      placeholder: t("domain.keywords_tab.exclude_placeholder"),
      exclude: true,
    },
  ];
}

// Traffic, then Volume: the order the filter tests count Min and Max fields in.
export function getKeywordRangeFilters(
  t: TranslateFn,
): RangeFilterDef<KeywordsFilterValues>[] {
  return [
    {
      title: t("domain.keywords_table.traffic"),
      chip: t("domain.keywords_table.traffic"),
      min: "minTraffic",
      max: "maxTraffic",
      format: (n) => compact.format(n),
      presets: [
        { label: "10+", min: "10", max: "" },
        { label: "100+", min: "100", max: "" },
        { label: "1K+", min: "1000", max: "" },
      ],
    },
    {
      title: t("keywords.optic.search_volume"),
      chip: t("domain.keywords_table.volume"),
      min: "minVol",
      max: "maxVol",
      format: (n) => compact.format(n),
      presets: [
        { label: t("keywords.optic.preset_under_1k"), min: "", max: "999" },
        { label: "100+", min: "100", max: "" },
        { label: "1K+", min: "1000", max: "" },
        { label: "10K+", min: "10000", max: "" },
      ],
    },
    {
      title: t("domain.keywords_table.rank"),
      chip: t("domain.keywords_table.rank"),
      min: "minRank",
      max: "maxRank",
      format: (n) => String(n),
      presets: [
        { label: t("domain.optic.preset_top_3"), min: "1", max: "3" },
        { label: t("domain.optic.preset_top_10"), min: "1", max: "10" },
        { label: "11–20", min: "11", max: "20" },
        { label: "21+", min: "21", max: "" },
      ],
    },
    {
      title: t("keywords.optic.keyword_difficulty"),
      chip: t("keywords.results.filters.difficulty"),
      min: "minKd",
      max: "maxKd",
      format: (n) => String(n),
      presets: [
        { label: t("keywords.optic.difficulty_easy"), min: "", max: "29" },
        {
          label: t("keywords.optic.difficulty_medium"),
          min: "30",
          max: "49",
        },
        { label: t("keywords.optic.difficulty_hard"), min: "50", max: "69" },
        {
          label: t("keywords.optic.difficulty_very_hard"),
          min: "70",
          max: "",
        },
      ],
    },
    {
      title: t("keywords.optic.cost_per_click"),
      chip: t("domain.keywords_table.cpc"),
      min: "minCpc",
      max: "maxCpc",
      unit: "$",
      format: (n) => `$${n}`,
      presets: [
        { label: t("keywords.optic.preset_under_1usd"), min: "", max: "0.99" },
        { label: "$1–$5", min: "1", max: "5" },
        { label: "$5+", min: "5", max: "" },
      ],
    },
  ];
}

// Top pages
export function getPageTextFilters(
  t: TranslateFn,
): TextFilter<PagesFilterValues>[] {
  return [
    {
      key: "include",
      chip: t("keywords.optic.chip_includes"),
      label: t("domain.optic.include_page_terms"),
      placeholder: t("domain.pages_tab.include_placeholder"),
    },
    {
      key: "exclude",
      chip: t("keywords.optic.chip_excludes"),
      label: t("domain.optic.exclude_page_terms"),
      placeholder: t("domain.pages_tab.exclude_placeholder"),
      exclude: true,
    },
  ];
}

// Traffic, then Keywords: the order the filter tests count Min and Max in.
export function getPageRangeFilters(
  t: TranslateFn,
): RangeFilterDef<PagesFilterValues>[] {
  return [
    {
      title: t("domain.keywords_table.traffic"),
      chip: t("domain.keywords_table.traffic"),
      min: "minTraffic",
      max: "maxTraffic",
      format: (n) => compact.format(n),
      presets: [
        { label: "10+", min: "10", max: "" },
        { label: "100+", min: "100", max: "" },
        { label: "1K+", min: "1000", max: "" },
      ],
    },
    {
      title: t("domain.pages_table.keywords"),
      chip: t("domain.pages_table.keywords"),
      min: "minVol",
      max: "maxVol",
      format: (n) => compact.format(n),
      presets: [
        { label: "5+", min: "5", max: "" },
        { label: "20+", min: "20", max: "" },
        { label: "100+", min: "100", max: "" },
      ],
    },
  ];
}
