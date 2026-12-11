import { useState } from "react";
import { FunnelSimpleIcon, XIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { Seg, Spinner } from "@/client/components/optic";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
  useLocale,
} from "@/client/lib/i18n";
import {
  effectiveSearchScope,
  SEARCH_PERFORMANCE_RANGES,
  searchSupportsDevice,
  searchSupportsQueries,
  searchTypeSupportsGenerativeAi,
  type SearchPerformanceDateRange,
  type SearchPerformanceSearch,
} from "@/types/schemas/search-performance";
import { countryName } from "./countries";
import {
  draftFromSearch,
  FilterSheet,
  searchFromDraft,
  type FilterDraft,
} from "./FilterSheet";
import {
  AiSearchLabel,
  getBrandLabels,
  getDeviceLabels,
  getScopeLabels,
  getTypeLabels,
} from "./filterLabels";
import { formatPeriod } from "./chartMath";
import type { Report } from "./SearchPerformanceColumns";

export function getRangeShortLabels(
  locale: Locale = getCurrentLocale(),
): Record<SearchPerformanceDateRange, string> {
  return {
    last_7_days: getTranslation(
      "search_performance.optic.range_short_7",
      locale,
    ),
    last_28_days: getTranslation(
      "search_performance.optic.range_short_28",
      locale,
    ),
    last_3_months: getTranslation(
      "search_performance.optic.range_short_3m",
      locale,
    ),
  };
}

const FILTER_KEYS = [
  "type",
  "scope",
  "device",
  "country",
  "brand",
  "pageText",
  "pageMatch",
  "queryText",
  "queryMatch",
] as const;

type Chip = {
  id: string;
  name: string;
  value: string;
  clear: Partial<SearchPerformanceSearch>;
};

/** The filters the report actually uses, as chips. Scope has its own toggle in
 *  the bar alongside the date range, so it doesn't repeat as a chip. */
function appliedChips(
  search: SearchPerformanceSearch,
  locale: Locale = getCurrentLocale(),
): Chip[] {
  const type = search.type ?? "web";
  const scope = effectiveSearchScope(type, search.scope);
  const hasQueries = searchSupportsQueries(type, scope);
  const typeLabels = getTypeLabels(locale);
  const deviceLabels = getDeviceLabels(locale);
  const brandLabels = getBrandLabels(locale);
  const chips: Chip[] = [];
  if (type !== "web")
    chips.push({
      id: "type",
      name: getTranslation("search_performance.filters.search_type", locale),
      value: typeLabels[type],
      clear: { type: undefined, tab: undefined },
    });
  if (search.device && searchSupportsDevice(type))
    chips.push({
      id: "device",
      name: getTranslation("search_performance.filters.device", locale),
      value: deviceLabels[search.device],
      clear: { device: undefined },
    });
  if (search.country)
    chips.push({
      id: "country",
      name: getTranslation("search_performance.filters.country", locale),
      value: countryName(search.country, locale),
      clear: { country: undefined },
    });
  if (search.brand && hasQueries && !search.queryText)
    chips.push({
      id: "brand",
      name: getTranslation("search_performance.tabs.queries", locale),
      value: brandLabels[search.brand],
      clear: { brand: undefined },
    });
  if (search.pageText)
    chips.push({
      id: "page",
      name: getTranslation(
        search.pageMatch === "equals"
          ? "search_performance.optic.chip_page_is"
          : "search_performance.optic.chip_page_contains",
        locale,
      ),
      value: search.pageText,
      clear: { pageText: undefined, pageMatch: undefined },
    });
  if (search.queryText && hasQueries)
    chips.push({
      id: "query",
      name: getTranslation(
        search.queryMatch === "equals"
          ? "search_performance.optic.chip_query_is"
          : "search_performance.optic.chip_query_contains",
        locale,
      ),
      value: search.queryText,
      clear: { queryText: undefined, queryMatch: undefined },
    });
  return chips;
}

export function filterCount(search: SearchPerformanceSearch) {
  return appliedChips(search).length;
}

/**
 * The report's scope, above everything: the date range, the filters
 * in use as chips, and the Filter button that edits them all as a draft.
 */
export function ScopeBar({
  search,
  report,
  fetching,
  onSearchChange,
}: {
  search: SearchPerformanceSearch;
  /** The loaded report: its dates, countries and brand split. */
  report: Report | undefined;
  fetching: boolean;
  onSearchChange: (update: Partial<SearchPerformanceSearch>) => void;
}) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FilterDraft>(() =>
    draftFromSearch(search),
  );
  const rangeLabels = getRangeShortLabels(locale);
  const scopeLabels = getScopeLabels(locale);
  const chips = appliedChips(search, locale);
  const type = search.type ?? "web";
  const supportsAi = searchTypeSupportsGenerativeAi(type);
  const scope = effectiveSearchScope(type, search.scope);
  // Google doesn't split this property's queries by brand.
  const brandAvailable =
    report?.brandClassified !== false || report.totals.impressions === 0;

  const openSheet = () => {
    setDraft(draftFromSearch(search));
    setOpen(true);
  };
  const applyAndClose = () => {
    setOpen(false);
    const update = searchFromDraft(draft, search);
    const changed = FILTER_KEYS.some((key) => update[key] !== search[key]);
    if (changed) onSearchChange(update);
  };

  return (
    <div className="sp-scope o-lens o-thick o-cast" data-glass="bar">
      <Seg
        label={t("search_performance.aria.search_scope")}
        value={scope}
        onChange={(next) =>
          onSearchChange({
            scope: next === "overall" ? undefined : next,
            tab: undefined,
            page: undefined,
          })
        }
        options={[
          { value: "overall" as const, label: scopeLabels.overall },
          {
            value: "generativeAi" as const,
            label: <AiSearchLabel />,
            disabled: !supportsAi,
          },
        ]}
      />
      <span className="o-vsep" aria-hidden />
      <Seg
        label={t("search_performance.aria.date_range")}
        value={search.range ?? "last_28_days"}
        onChange={(range) => onSearchChange({ range, page: undefined })}
        options={SEARCH_PERFORMANCE_RANGES.map((range) => ({
          value: range,
          label: rangeLabels[range],
        }))}
      />
      <span className="o-vsep" aria-hidden />
      <div className="sp-chips">
        {chips.map((chip) => (
          <span key={chip.id} className="o-chip">
            <button
              type="button"
              onClick={openSheet}
              title={t("search_performance.optic.edit_filters")}
            >
              <span className="o-k">{chip.name}</span>
              <span className="sp-chip-v">{chip.value}</span>
            </button>
            <button
              type="button"
              className="o-x"
              aria-label={t("search_performance.optic.remove_filter_aria", {
                name: chip.name.toLowerCase(),
              })}
              onClick={() => onSearchChange({ page: undefined, ...chip.clear })}
            >
              <XIcon aria-hidden />
            </button>
          </span>
        ))}
        <Popover
          open={open}
          onOpenChange={(next) => (next ? openSheet() : applyAndClose())}
        >
          <PopoverTrigger
            render={
              <button
                type="button"
                className="o-btn o-btn-quiet"
                data-filter-trigger
              />
            }
          >
            <FunnelSimpleIcon aria-hidden />
            {chips.length > 0
              ? t("search_performance.optic.edit_filters")
              : t("search_performance.optic.filter_btn")}
            {chips.length === 0 ? <span className="o-kbd">F</span> : null}
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={10}
            className="o-filter-pop o-area-search-performance sp-filter-pop gap-0"
          >
            <FilterSheet
              draft={draft}
              onChange={(patch) =>
                setDraft((current) => ({ ...current, ...patch }))
              }
              countries={report?.countries ?? []}
              brandAvailable={brandAvailable}
              onApply={applyAndClose}
              onClearAll={() => setDraft(draftFromSearch({}))}
            />
          </PopoverContent>
        </Popover>
      </div>
      <span className="o-grow" />
      <span className="sp-scope-end">
        {fetching ? (
          <Spinner label={t("search_performance.optic.updating_report")} />
        ) : null}
        {report ? (
          <span className="sp-dates">
            {formatPeriod(report.range.startDate, report.range.endDate, locale)}
            <span className="sp-vs">
              {" "}
              {t("search_performance.optic.vs_short")}{" "}
              {formatPeriod(
                report.range.prevStartDate,
                report.range.prevEndDate,
                locale,
              )}
            </span>
          </span>
        ) : null}
      </span>
    </div>
  );
}
