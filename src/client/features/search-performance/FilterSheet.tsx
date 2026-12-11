import { useId } from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import {
  GSC_BRANDED_CLASSIFICATIONS,
  type GscBrandedClassification,
} from "@/shared/gsc";
import {
  effectiveSearchScope,
  GSC_DEVICES,
  SEARCH_PERFORMANCE_SCOPES,
  SEARCH_PERFORMANCE_TYPES,
  searchSupportsDevice,
  searchSupportsQueries,
  searchTypeSupportsGenerativeAi,
  type SearchPerformanceDevice,
  type SearchPerformanceScope,
  type SearchPerformanceSearch,
  type SearchPerformanceType,
} from "@/types/schemas/search-performance";
import { countryName } from "./countries";
import {
  AiSearchLabel,
  getBrandLabels,
  getDeviceLabels,
  getScopeLabels,
  getTypeLabels,
} from "./filterLabels";
import { formatCount } from "./SearchPerformanceColumns";

type Match = "contains" | "equals";

/** What the sheet edits. The report only changes when it is applied. */
export type FilterDraft = {
  type: SearchPerformanceType;
  scope: SearchPerformanceScope;
  device: SearchPerformanceDevice | "all";
  country: string;
  brand: GscBrandedClassification | "all";
  pageText: string;
  pageMatch: Match;
  queryText: string;
  queryMatch: Match;
};

export function draftFromSearch(search: SearchPerformanceSearch): FilterDraft {
  const type = search.type ?? "web";
  return {
    type,
    scope: effectiveSearchScope(type, search.scope),
    device: search.device ?? "all",
    country: search.country ?? "",
    brand: search.brand ?? "all",
    pageText: search.pageText ?? "",
    pageMatch: search.pageMatch ?? "contains",
    queryText: search.queryText ?? "",
    queryMatch: search.queryMatch ?? "contains",
  };
}

/**
 * The URL update for a draft. Only overall Web search has queries (and brand
 * splits), Google rejects a device filter on Discover, Google News has no
 * generative AI scope, and Google can't combine the brand split with a query
 * filter.
 */
export function searchFromDraft(
  draft: FilterDraft,
  previous: SearchPerformanceSearch,
): Partial<SearchPerformanceSearch> {
  const scope = effectiveSearchScope(draft.type, draft.scope);
  const hasQueries = searchSupportsQueries(draft.type, scope);
  const pageText = draft.pageText.trim();
  const queryText = hasQueries ? draft.queryText.trim() : "";
  const prevType = previous.type ?? "web";
  const prevScope = effectiveSearchScope(prevType, previous.scope);
  const viewChanged = draft.type !== prevType || scope !== prevScope;
  return {
    page: undefined,
    // Changing type or scope can change which tabs exist.
    ...(viewChanged ? { tab: undefined } : {}),
    type: draft.type === "web" ? undefined : draft.type,
    scope: scope === "overall" ? undefined : scope,
    device:
      !searchSupportsDevice(draft.type) || draft.device === "all"
        ? undefined
        : draft.device,
    country: draft.country || undefined,
    brand:
      hasQueries && !queryText && draft.brand !== "all"
        ? draft.brand
        : undefined,
    pageText: pageText || undefined,
    pageMatch: pageText && draft.pageMatch === "equals" ? "equals" : undefined,
    queryText: queryText || undefined,
    queryMatch:
      queryText && draft.queryMatch === "equals" ? "equals" : undefined,
  };
}

/**
 * Every filter for the report, as a draft. It edits; the page applies it when
 * the sheet closes, so nothing reloads while you set several at once.
 */
export function FilterSheet({
  draft,
  onChange,
  countries,
  brandAvailable,
  onApply,
  onClearAll,
}: {
  draft: FilterDraft;
  onChange: (patch: Partial<FilterDraft>) => void;
  countries: { key: string; clicks: number }[];
  /** False where Google doesn't split this property's queries by brand. */
  brandAvailable: boolean;
  onApply: () => void;
  onClearAll: () => void;
}) {
  const { locale, t } = useLocale();
  const typeLabels = getTypeLabels(locale);
  const scopeLabels = getScopeLabels(locale);
  const deviceLabels = getDeviceLabels(locale);
  const brandLabels = getBrandLabels(locale);
  const matchOptions: { value: Match; label: string }[] = [
    {
      value: "contains",
      label: t("search_performance.filters.match_contains"),
    },
    { value: "equals", label: t("search_performance.optic.match_exactly") },
  ];
  const id = useId();
  const supportsAi = searchTypeSupportsGenerativeAi(draft.type);
  const scope = effectiveSearchScope(draft.type, draft.scope);
  const hasQueries = searchSupportsQueries(draft.type, scope);
  const hasQuery = draft.queryText.trim() !== "";
  const countryItems = [
    { value: "", label: t("search_performance.countries.all") },
    ...(draft.country && !countries.some((row) => row.key === draft.country)
      ? [{ value: draft.country, label: countryName(draft.country, locale) }]
      : []),
    ...countries.map((row) => ({
      value: row.key,
      label: countryName(row.key, locale),
      clicks: row.clicks,
    })),
  ];
  const hasAny =
    draft.type !== "web" ||
    scope !== "overall" ||
    draft.device !== "all" ||
    draft.country !== "" ||
    draft.brand !== "all" ||
    draft.pageText.trim() !== "" ||
    draft.queryText.trim() !== "";

  return (
    <form
      className="sp-sheet"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="o-pop-h">
        <b>{t("search_performance.optic.filter_report_title")}</b>
        <span>{t("search_performance.optic.applies_on_close")}</span>
      </div>
      <div className="sp-sheet-body">
        <div className="sp-frow">
          <span className="sp-flabel">
            {t("search_performance.filters.search_type")}
          </span>
          <Seg
            block
            label={t("search_performance.filters.search_type")}
            value={draft.type}
            onChange={(type) => onChange({ type })}
            options={SEARCH_PERFORMANCE_TYPES.map((type) => ({
              value: type,
              label: typeLabels[type],
            }))}
          />
        </div>
        <div className="sp-frow">
          <span className="sp-flabel">
            {t("search_performance.filters.scope")}
          </span>
          <div className="sp-fcontrol">
            <Seg
              block
              label={t("search_performance.filters.scope")}
              value={scope}
              onChange={(nextScope) => onChange({ scope: nextScope })}
              options={SEARCH_PERFORMANCE_SCOPES.map((option) => ({
                value: option,
                label:
                  option === "generativeAi" ? (
                    <AiSearchLabel />
                  ) : (
                    scopeLabels[option]
                  ),
                disabled: option === "generativeAi" && !supportsAi,
              }))}
            />
            {!supportsAi ? (
              <p className="sp-fhint">
                {t("search_performance.optic.ai_news_unsupported")}
              </p>
            ) : null}
          </div>
        </div>
        {searchSupportsDevice(draft.type) ? (
          <div className="sp-frow">
            <span className="sp-flabel">
              {t("search_performance.filters.device")}
            </span>
            <Seg
              block
              label={t("search_performance.filters.device")}
              value={draft.device}
              onChange={(device) => onChange({ device })}
              options={[
                { value: "all" as const, label: t("common.all") },
                ...GSC_DEVICES.map((device) => ({
                  value: device,
                  label: deviceLabels[device],
                })),
              ]}
            />
          </div>
        ) : null}
        <div className="sp-frow">
          <span className="sp-flabel" id={`${id}-country`}>
            {t("search_performance.filters.country")}
          </span>
          <Select
            items={countryItems}
            value={draft.country}
            onValueChange={(next) => onChange({ country: next ?? "" })}
          >
            <SelectTrigger
              className="sp-select"
              aria-labelledby={`${id}-country`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="o-area-search-performance sp-select-pop">
              {countryItems.map((item) => (
                <SelectItem key={item.value || "all"} value={item.value}>
                  <span className="sp-opt">
                    <span>{item.label}</span>
                    {"clicks" in item ? (
                      <span className="sp-opt-n">
                        {t("search_performance.optic.country_clicks", {
                          count: formatCount(item.clicks, locale),
                        })}
                      </span>
                    ) : null}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {hasQueries && (brandAvailable || draft.brand !== "all") ? (
          <div className="sp-frow">
            <span className="sp-flabel">
              {t("search_performance.tabs.queries")}
            </span>
            <div className="sp-fcontrol">
              <Seg
                block
                label={t("search_performance.optic.branded_queries_aria")}
                value={hasQuery ? "all" : draft.brand}
                onChange={(brand) => onChange({ brand })}
                options={[
                  { value: "all" as const, label: t("common.all") },
                  ...GSC_BRANDED_CLASSIFICATIONS.map((brand) => ({
                    value: brand,
                    label: brandLabels[brand],
                    disabled: hasQuery,
                  })),
                ]}
              />
              {hasQuery ? (
                <p className="sp-fhint">
                  {t("search_performance.optic.brand_query_conflict_hint")}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="sp-sheet-sep" />

        <div className="sp-frow">
          <span className="sp-flabel">
            {t("search_performance.filters.page_url")}
          </span>
          <div className="sp-text-filter">
            <Seg
              label={t("search_performance.filters.page_match_aria")}
              value={draft.pageMatch}
              onChange={(pageMatch) => onChange({ pageMatch })}
              options={matchOptions}
            />
            <span className="o-field">
              <MagnifyingGlassIcon aria-hidden />
              <input
                value={draft.pageText}
                maxLength={4096}
                placeholder={t("search_performance.optic.page_url_placeholder")}
                aria-label={t(
                  "search_performance.filters.page_url_filter_aria",
                )}
                onChange={(event) => onChange({ pageText: event.target.value })}
              />
            </span>
          </div>
        </div>
        {hasQueries ? (
          <div className="sp-frow">
            <span className="sp-flabel">
              {t("search_performance.filters.query")}
            </span>
            <div className="sp-text-filter">
              <Seg
                label={t("search_performance.filters.query_match_aria")}
                value={draft.queryMatch}
                onChange={(queryMatch) => onChange({ queryMatch })}
                options={matchOptions}
              />
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={draft.queryText}
                  maxLength={4096}
                  placeholder={t("search_performance.optic.query_placeholder")}
                  aria-label={t("search_performance.filters.query_filter_aria")}
                  onChange={(event) =>
                    onChange({ queryText: event.target.value })
                  }
                />
              </span>
            </div>
          </div>
        ) : null}
        <p className="sp-fhint sp-fnote">
          {t(
            hasQueries
              ? "search_performance.optic.filter_match_help"
              : "search_performance.optic.filter_match_help_pages",
          )}
        </p>
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={onClearAll}
        >
          {t("search_performance.filters.clear_all")}
        </button>
        <button type="submit" className="o-btn o-btn-primary o-sm">
          {t("search_performance.filters.apply")}
        </button>
      </div>
    </form>
  );
}
