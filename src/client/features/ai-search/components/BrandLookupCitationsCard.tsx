import { useMemo, useState } from "react";
import {
  copyLines,
  ExportMenu,
  FilterChip,
  FilterSheet,
  fmtInt,
  type GridSort,
  Seg,
} from "@/client/components/optic";
import { exportRows } from "@/client/lib/exportRows";
import { useLocale } from "@/client/lib/i18n";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import {
  filterQueries,
  filterTopPages,
} from "@/client/features/ai-search/brandLookupFiltering";
import type { CitationTab } from "@/client/features/ai-search/brandLookupFilterTypes";
import { useBrandLookupFilters } from "@/client/features/ai-search/useBrandLookupFilters";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import {
  brandLookupExportFilename,
  buildBrandLookupExport,
} from "./brandLookupExport";
import { BrandLookupFilterPanel } from "./BrandLookupFilterPanel";
import {
  chips,
  EMPTY_DRAFT,
  getNoun,
  getPlaceholders,
  getRange,
  pagesDraft,
  queriesDraft,
  sortRows,
  toPages,
  toQueries,
  type CitationDraft,
  type Chip,
} from "./citationFilters";
import { type TopPageRow, type TopQueryRow } from "./BrandLookupCitationTables";
import { CitationsGridBody } from "./BrandLookupCitationsGrid";
import { ModelIcon } from "./marks";

/**
 * Where the brand is cited: the sampled prompts whose answers cite it, and the
 * pages cited in those answers. Each prompt is one click from Prompt Explorer.
 */
export function BrandLookupCitations({
  result,
  projectId,
}: {
  result: BrandLookupResult;
  projectId: string;
}) {
  const { t } = useLocale();
  const [tab, setTab] = useState<CitationTab>("queries");
  const filters = useBrandLookupFilters(projectId);
  const [pagesSort, setPagesSort] = useState<GridSort>({
    field: "capturedVolume",
    dir: "desc",
  });
  const [queriesSort, setQueriesSort] = useState<GridSort>({
    field: "aiSearchVolume",
    dir: "desc",
  });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CitationDraft>(EMPTY_DRAFT);

  // The platform column only earns its place when a tab spans both platforms;
  // otherwise the caption names the one platform.
  const queryPlatforms = [...new Set(result.topQueries.map((q) => q.platform))];
  const pagePlatforms = [...new Set(result.topPages.map((p) => p.platform))];
  // Under a URL scope `resolvedTarget` carries the path; the "You" mark and
  // the Prompt Explorer brand highlight both want the bare hostname.
  const targetDomain =
    result.detectedTargetType === "domain"
      ? (result.resolvedTarget.split("/")[0] ?? null)
      : null;
  const brand = targetDomain ?? result.resolvedTarget;
  // Page rows are already narrowed server-side; say so instead of implying the
  // pre-scope "everything cited alongside the brand" set.
  const isUrlScoped = result.aggregatesAreDomainLevel;

  const pages = useMemo(
    () =>
      sortRows(
        filterTopPages(result.topPages, filters.pages.values),
        pagesSort,
        (row: TopPageRow) =>
          pagesSort.field === "mentions" ? row.mentions : row.capturedVolume,
      ),
    [result.topPages, filters.pages.values, pagesSort],
  );
  const queries = useMemo(
    () =>
      sortRows(
        filterQueries(result.topQueries, filters.queries.values),
        queriesSort,
        (row: TopQueryRow) => row.aiSearchVolume,
      ),
    [result.topQueries, filters.queries.values, queriesSort],
  );

  const onPages = tab === "pages";
  const noun = getNoun(tab, t);
  const applied = onPages
    ? pagesDraft(filters.pages.values)
    : queriesDraft(filters.queries.values);
  const active = chips(tab, applied, t);
  const total = onPages ? result.topPages.length : result.topQueries.length;
  const shown = onPages ? pages.length : queries.length;
  const platforms = onPages ? pagePlatforms : queryPlatforms;
  const onePlatform = platforms.length === 1 ? platforms[0] : null;

  const apply = (next: CitationDraft) => {
    if (onPages) filters.pages.set(toPages(next));
    else filters.queries.set(toQueries(next));
  };
  const clearChip = (key: Chip["key"]) =>
    apply(
      key === "range"
        ? { ...applied, min: "", max: "" }
        : { ...applied, [key]: "" },
    );
  const openSheet = () => {
    setDraft(applied);
    // Bring the table up under the band first, so the sheet opens below its
    // button with the table in view.
    document
      .querySelector(".bl-cites")
      ?.scrollIntoView({ block: "start", behavior: "instant" });
    setOpen(true);
  };
  const applyAndClose = () => {
    apply(draft);
    setOpen(false);
  };
  const draftShown = onPages
    ? filterTopPages(result.topPages, toPages(draft)).length
    : filterQueries(result.topQueries, toQueries(draft)).length;

  const onExport = (format: "csv" | "excel" | "sheets") => {
    const table = buildBrandLookupExport(tab, pages, queries);
    void exportRows({
      format,
      feature: `brand_lookup_${tab}`,
      ...table,
      filename: brandLookupExportFilename(tab, result.resolvedTarget),
    });
  };

  return (
    <section
      className="o-panel o-results bl-cites o-thick o-cast"
      aria-label={t("ai_visibility.tab_citations")}
    >
      <header className="o-res-head">
        <Seg
          label={t("ai_visibility.tab_citations")}
          value={tab}
          onChange={setTab}
          options={[
            {
              value: "queries",
              label: (
                <>
                  {t("brand_lookup.details.prompts_tab")}{" "}
                  <span className="bl-seg-n">{result.topQueries.length}</span>
                </>
              ),
            },
            {
              value: "pages",
              label: (
                <>
                  {t("brand_lookup.details.cited_pages_tab")}{" "}
                  <span className="bl-seg-n">{result.topPages.length}</span>
                </>
              ),
            },
          ]}
        />
        <div className="o-filters">
          {active.map((chip) => (
            <FilterChip
              key={chip.key}
              name={chip.name}
              value={chip.value}
              onEdit={openSheet}
              onRemove={() => clearChip(chip.key)}
            />
          ))}
          <FilterSheet
            open={open}
            onOpen={openSheet}
            onClose={applyAndClose}
            active={active.length}
            disabled={total === 0}
          >
            <BrandLookupFilterPanel
              noun={noun}
              values={draft}
              onChange={(patch) =>
                setDraft((current) => ({ ...current, ...patch }))
              }
              onApply={applyAndClose}
              shown={draftShown}
              total={total}
              platforms={platforms}
              range={getRange(tab, t)}
              rangeData={
                onPages
                  ? result.topPages.map((row) => row.mentions)
                  : result.topQueries.map((row) => row.aiSearchVolume)
              }
              placeholders={getPlaceholders(tab, t)}
            />
          </FilterSheet>
        </div>
        <span className="o-grow" />
        <ExportMenu
          disabled={shown === 0}
          label={t(
            active.length > 0
              ? "brand_lookup.details.export_filtered_rows"
              : "brand_lookup.details.export_rows",
            {
              count: fmtInt(shown),
              noun: shown === 1 ? noun.one : noun.many,
            },
          )}
          onExport={onExport}
          onCopy={() =>
            void copyLines(
              onPages
                ? pages.map((row) => row.url)
                : queries.map((row) => row.question),
              onPages
                ? {
                    one: t("brand_lookup.details.page_url_one"),
                    many: t("brand_lookup.details.page_url_many"),
                  }
                : {
                    one: t("brand_lookup.details.noun_prompt_one"),
                    many: t("brand_lookup.details.noun_prompt_many"),
                  },
            )
          }
          copyLabel={
            onPages
              ? t("brand_lookup.details.copy_page_urls")
              : t("brand_lookup.details.copy_prompts")
          }
        />
      </header>
      <p className="bl-caption">
        <span>
          {onPages ? (
            <>
              {isUrlScoped
                ? t("brand_lookup.details.caption_pages_scoped_prefix")
                : t("brand_lookup.details.caption_pages_unscoped_prefix")}
              <b>{result.resolvedTarget}</b>
              {isUrlScoped
                ? "."
                : t("brand_lookup.details.caption_pages_unscoped_mid")}{" "}
              {t("brand_lookup.details.caption_pages_examples")}
            </>
          ) : (
            <>
              {t("brand_lookup.details.caption_queries_prefix")}
              {isUrlScoped
                ? t("brand_lookup.details.caption_queries_scoped_mid")
                : null}
              <b>{result.resolvedTarget}</b>
              {isUrlScoped
                ? "."
                : t("brand_lookup.details.caption_queries_unscoped_suffix")}
            </>
          )}
        </span>
        {onePlatform ? (
          <span className="bl-caption-platform">
            <ModelIcon k={onePlatform} />
            {formatPlatformLabel(onePlatform)}
          </span>
        ) : null}
      </p>
      <CitationsGridBody
        total={total}
        shown={shown}
        onPages={onPages}
        isUrlScoped={isUrlScoped}
        resolvedTarget={result.resolvedTarget}
        noun={noun}
        pagePlatforms={pagePlatforms}
        queryPlatforms={queryPlatforms}
        targetDomain={targetDomain}
        projectId={projectId}
        brand={brand}
        pages={pages}
        queries={queries}
        pagesSort={pagesSort}
        queriesSort={queriesSort}
        onPagesSort={setPagesSort}
        onQueriesSort={setQueriesSort}
        onClearFilters={() => apply(EMPTY_DRAFT)}
      />
    </section>
  );
}
