import { fmtCompact, rangeText } from "@/client/components/optic";
import { getTranslation } from "@/client/lib/i18n";
import type {
  BacklinksTabFilterValues,
  ReferringDomainsFilterValues,
  TopPagesFilterValues,
} from "../backlinksFilterTypes";

type Preset = { label: string; min: string; max: string };
type TranslateFn = (key: string) => string;

/** One section of a filter sheet, over the keys of one tab's filter values. */
export type FilterGroup<T> =
  | {
      kind: "terms";
      include: keyof T & string;
      exclude: keyof T & string;
      what: string;
      includePlaceholder: string;
      excludePlaceholder: string;
    }
  | {
      kind: "range";
      min: keyof T & string;
      max: keyof T & string;
      title: string;
      scale: "score" | "count";
      presets: Preset[];
    }
  | {
      kind: "links";
      linkType: keyof T & string;
      hideLost: keyof T & string;
      hideBroken: keyof T & string;
    };

const SCORE_STOPS = Array.from({ length: 21 }, (_, index) => index * 5);
const COUNT_STOPS = [0, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000, 10000];

export function scaleProps(scale: "score" | "count") {
  return scale === "score"
    ? { stops: SCORE_STOPS, openEnded: false, format: (n: number) => String(n) }
    : {
        stops: COUNT_STOPS,
        openEnded: true,
        format: (n: number) => fmtCompact(n),
      };
}

const AUTHORITY_PRESETS: Preset[] = [
  { label: "20+", min: "20", max: "" },
  { label: "40+", min: "40", max: "" },
  { label: "60+", min: "60", max: "" },
];
function getSpamPresets(t: TranslateFn): Preset[] {
  return [
    { label: t("backlinks.optic.preset_under_10"), min: "", max: "9" },
    { label: t("backlinks.optic.preset_under_40"), min: "", max: "39" },
    { label: "40+", min: "40", max: "" },
  ];
}
const COUNT_PRESETS: Preset[] = [
  { label: "2+", min: "2", max: "" },
  { label: "10+", min: "10", max: "" },
  { label: "100+", min: "100", max: "" },
];

export function getLinkGroups(
  t: TranslateFn,
): FilterGroup<BacklinksTabFilterValues>[] {
  const spamPresets = getSpamPresets(t);
  return [
    {
      kind: "terms",
      include: "include",
      exclude: "exclude",
      what: t("backlinks.optic.group_linking_page_url"),
      includePlaceholder: "blog, news",
      excludePlaceholder: "forum, directory",
    },
    {
      kind: "range",
      min: "minDomainRank",
      max: "maxDomainRank",
      title: t("backlinks.optic.domain_authority"),
      scale: "score",
      presets: AUTHORITY_PRESETS,
    },
    {
      kind: "range",
      min: "minLinkAuthority",
      max: "maxLinkAuthority",
      title: t("backlinks.filters.link_authority"),
      scale: "score",
      presets: AUTHORITY_PRESETS,
    },
    {
      kind: "range",
      min: "minSpamScore",
      max: "maxSpamScore",
      title: t("backlinks.filters.spam_score"),
      scale: "score",
      presets: spamPresets,
    },
    {
      kind: "links",
      linkType: "linkType",
      hideLost: "hideLost",
      hideBroken: "hideBroken",
    },
  ];
}

export function getDomainGroups(
  t: TranslateFn,
): FilterGroup<ReferringDomainsFilterValues>[] {
  const spamPresets = getSpamPresets(t);
  return [
    {
      kind: "terms",
      include: "include",
      exclude: "exclude",
      what: t("backlinks.domains_table.domain"),
      includePlaceholder: "blog, .edu",
      excludePlaceholder: "forum, directory",
    },
    {
      kind: "range",
      min: "minBacklinks",
      max: "maxBacklinks",
      title: t("backlinks.filters.backlinks"),
      scale: "count",
      presets: COUNT_PRESETS,
    },
    {
      kind: "range",
      min: "minRank",
      max: "maxRank",
      title: t("backlinks.optic.domain_authority"),
      scale: "score",
      presets: AUTHORITY_PRESETS,
    },
    {
      kind: "range",
      min: "minSpamScore",
      max: "maxSpamScore",
      title: t("backlinks.filters.spam_score"),
      scale: "score",
      presets: spamPresets,
    },
  ];
}

export function getPageGroups(
  t: TranslateFn,
): FilterGroup<TopPagesFilterValues>[] {
  return [
    {
      kind: "terms",
      include: "include",
      exclude: "exclude",
      what: t("backlinks.optic.group_page_url"),
      includePlaceholder: "/blog, /docs",
      excludePlaceholder: "/tag, /author",
    },
    {
      kind: "range",
      min: "minBacklinks",
      max: "maxBacklinks",
      title: t("backlinks.filters.backlinks"),
      scale: "count",
      presets: COUNT_PRESETS,
    },
    {
      kind: "range",
      min: "minReferringDomains",
      max: "maxReferringDomains",
      title: t("backlinks.overview.stats.referring_domains"),
      scale: "count",
      presets: COUNT_PRESETS,
    },
    {
      kind: "range",
      min: "minRank",
      max: "maxRank",
      title: t("backlinks.optic.page_authority"),
      scale: "score",
      presets: AUTHORITY_PRESETS,
    },
  ];
}

/** An applied filter as a chip: a muted name, its value, and the keys it clears. */
export type FilterChip<T> = {
  id: string;
  name: string;
  value: string;
  keys: (keyof T & string)[];
};

export function filterChips<T extends Record<string, string>>(
  groups: FilterGroup<T>[],
  values: T,
  t: TranslateFn = (key) => getTranslation(key),
): FilterChip<T>[] {
  const chips: FilterChip<T>[] = [];
  const set = (key: keyof T & string) => values[key].trim() !== "";
  for (const group of groups) {
    if (group.kind === "terms") {
      if (set(group.include))
        chips.push({
          id: group.include,
          name: t("backlinks.optic.chip_contains"),
          value: values[group.include],
          keys: [group.include],
        });
      if (set(group.exclude))
        chips.push({
          id: group.exclude,
          name: t("backlinks.optic.chip_excludes"),
          value: values[group.exclude],
          keys: [group.exclude],
        });
    } else if (group.kind === "range") {
      if (set(group.min) || set(group.max))
        chips.push({
          id: group.min,
          name: group.title,
          value: rangeText(
            values[group.min],
            values[group.max],
            scaleProps(group.scale).format,
          ),
          keys: [group.min, group.max],
        });
    } else {
      const type = values[group.linkType];
      if (type === "dofollow" || type === "nofollow")
        chips.push({
          id: group.linkType,
          name: "",
          value:
            type === "dofollow"
              ? t("backlinks.optic.chip_follow_only")
              : t("backlinks.optic.chip_nofollow_only"),
          keys: [group.linkType],
        });
      if (values[group.hideLost] === "true")
        chips.push({
          id: group.hideLost,
          name: "",
          value: t("backlinks.optic.chip_lost_hidden"),
          keys: [group.hideLost],
        });
      if (values[group.hideBroken] === "true")
        chips.push({
          id: group.hideBroken,
          name: "",
          value: t("backlinks.optic.chip_broken_hidden"),
          keys: [group.hideBroken],
        });
    }
  }
  return chips;
}
