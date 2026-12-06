import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useLocale } from "@/client/lib/i18n";
import {
  WarningIcon,
  BookmarkSimpleIcon,
  ArrowClockwiseIcon,
  UploadSimpleIcon,
} from "@phosphor-icons/react";
import {
  ExportMenu,
  fmtInt,
  Pager,
  Seg,
  SectionMessage,
  Spinner,
  type GridSort,
} from "@/client/components/optic";
import type { SavedKeywordRow, SavedKeywordTagSummary } from "@/types/keywords";
import { SavedKeywordsFilters } from "./SavedKeywordsFilters";
import { SavedKeywordsNoMatches } from "./SavedKeywordsNoMatches";
import { SavedKeywordsTable } from "./SavedKeywordsTable";
import { SavedKeywordsTagRail } from "./SavedKeywordsTagRail";
import {
  activeGroups,
  matchesSavedKeywordFilters,
  type SavedKeywordsFilterValues,
} from "./savedKeywordsFilterTypes";
import { SAVED_KEYWORD_PAGE_SIZES } from "./savedKeywordsUtils";
import type { SavedKeywordsExportFormat } from "./useSavedKeywordsExport";

const GHOST_WIDTHS = [62, 48, 70, 40, 56, 66, 44, 58, 50, 64];

/** Below this panel width the table drops its hover actions. */
const COMPACT_WIDTH = 640;

type Props = {
  projectId: string;
  /** The current page of keywords. */
  rows: SavedKeywordRow[];
  /** Keywords the filters and tags show, across pages. */
  shown: number;
  /** Every saved keyword in the project; null until known. */
  total: number | null;
  /** The first page has arrived (it may be an older one while refetching). */
  hasData: boolean;
  fetching: boolean;
  loadError: { message: string; retry: () => void; retrying: boolean } | null;
  tags: SavedKeywordTagSummary[];
  selectedTagIds: string[];
  onTagsChange: (tagIds: string[]) => void;
  onManageTags: () => void;
  filters: SavedKeywordsFilterValues;
  onFiltersChange: (values: SavedKeywordsFilterValues) => void;
  /** Clears the filters and the tags at once. */
  onClearAll: () => void;
  /** Every saved keyword, loaded on demand for the filter sheet's counts. */
  allRows: SavedKeywordRow[] | undefined;
  onNeedAllRows: () => void;
  sort: GridSort | undefined;
  onSort: (field: string) => void;
  selected: Set<string>;
  onSelect: (next: Set<string>) => void;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  exporting: boolean;
  onExport: (format: SavedKeywordsExportFormat) => void;
  onImport: () => void;
};

/** The saved keywords: tags, filters, the table, and its pages. */
export function SavedKeywordsPanel(props: Props) {
  const { t } = useLocale();
  const panelRef = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(1200);
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const resize = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    resize.observe(el);
    return () => resize.disconnect();
  }, []);

  const { hasData, loadError, total, shown, rows } = props;
  const loading = !hasData && !loadError;
  const filtered =
    props.selectedTagIds.length > 0 || activeGroups(props.filters).length > 0;
  const empty = hasData && total === 0;

  if (empty) {
    return (
      <section className="o-panel o-thick o-cast o-sk-panel">
        <SectionMessage
          icon={BookmarkSimpleIcon}
          title={t("saved_keywords.optic.empty_title")}
          actions={
            <>
              <Link
                to="/p/$projectId/keywords"
                params={{ projectId: props.projectId }}
                className="o-btn o-btn-primary o-sm"
              >
                {t("saved_keywords.optic.open_kw_research")}
              </Link>
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={props.onImport}
              >
                <UploadSimpleIcon aria-hidden />
                {t("saved_keywords.optic.import_title")}
              </button>
            </>
          }
        >
          {t("saved_keywords.optic.empty_desc")}
        </SectionMessage>
      </section>
    );
  }

  const range = {
    start: (props.page - 1) * props.pageSize + 1,
    end: Math.min(props.page * props.pageSize, shown),
    pageCount: Math.max(1, Math.ceil(shown / props.pageSize)),
  };

  return (
    <section
      ref={panelRef}
      className="o-panel o-results o-thick o-cast o-sk-panel"
      aria-labelledby="sk-title"
      aria-busy={props.fetching}
      data-compact={width < COMPACT_WIDTH ? "" : undefined}
    >
      <header className="o-res-head">
        <h2 className="o-panel-title" id="sk-title">
          {t("keywords.search_bar.aria_label")}
          {hasData ? (
            <span className="o-count">
              {filtered && total != null
                ? t("keywords.optic.count_of", {
                    count: fmtInt(shown),
                    total: fmtInt(total),
                  })
                : fmtInt(shown)}
            </span>
          ) : null}
        </h2>
        {hasData ? (
          <SavedKeywordsFilters
            values={props.filters}
            onApply={props.onFiltersChange}
            rows={baseRows(props.allRows, props.selectedTagIds)}
            onOpen={props.onNeedAllRows}
          />
        ) : null}
        <span className="o-grow" />
        {hasData ? (
          <ExportMenu
            disabled={shown === 0 || props.exporting}
            label={
              filtered
                ? shown === 1
                  ? t("saved_keywords.optic.export_filtered_one")
                  : t("saved_keywords.optic.export_filtered_many", {
                      count: fmtInt(shown),
                    })
                : shown === 1
                  ? t("saved_keywords.optic.export_one")
                  : t("saved_keywords.optic.export_many", {
                      count: fmtInt(shown),
                    })
            }
            onExport={props.onExport}
          />
        ) : null}
      </header>
      {hasData && props.tags.length > 0 ? (
        <SavedKeywordsTagRail
          tags={props.tags}
          selectedIds={props.selectedTagIds}
          total={total}
          onChange={props.onTagsChange}
          onManage={props.onManageTags}
        />
      ) : null}
      {loading ? (
        <LoadingRows />
      ) : loadError && !hasData ? (
        <SectionMessage
          icon={WarningIcon}
          tone="bad"
          title={t("saved_keywords.optic.load_error_title")}
          divider
          actions={<RetryButton error={loadError} />}
        >
          {loadError.message}
        </SectionMessage>
      ) : (
        <>
          {loadError ? (
            <div className="o-error-strip o-sk-strip" role="alert">
              <WarningIcon aria-hidden />
              <span>{loadError.message}</span>
              <RetryButton error={loadError} />
            </div>
          ) : null}
          {shown === 0 ? (
            <SavedKeywordsNoMatches
              allRows={props.allRows}
              filters={props.filters}
              selectedTagIds={props.selectedTagIds}
              tags={props.tags}
              onNeedAllRows={props.onNeedAllRows}
              onFiltersChange={props.onFiltersChange}
              onTagsChange={props.onTagsChange}
              onClearAll={props.onClearAll}
            />
          ) : (
            <>
              <SavedKeywordsTable
                projectId={props.projectId}
                rows={rows}
                sort={props.sort}
                onSort={props.onSort}
                selected={props.selected}
                onSelect={props.onSelect}
                selectedTagIds={props.selectedTagIds}
                onToggleTag={(tagId) =>
                  props.onTagsChange(
                    props.selectedTagIds.includes(tagId)
                      ? props.selectedTagIds.filter((id) => id !== tagId)
                      : [...props.selectedTagIds, tagId],
                  )
                }
                showTags={props.tags.length > 0}
                compact={width < COMPACT_WIDTH}
              />
              <footer className="o-res-foot">
                <span className="o-tnum">
                  {range.pageCount > 1
                    ? t("keywords.optic.range_keywords", {
                        start: fmtInt(range.start),
                        end: fmtInt(range.end),
                        total: fmtInt(shown),
                      })
                    : shown === 1
                      ? t("saved_keywords.optic.total_one")
                      : t("keywords.optic.total_keywords", {
                          count: fmtInt(shown),
                        })}
                </span>
                <div className="o-right">
                  {shown > SAVED_KEYWORD_PAGE_SIZES[0] ? (
                    <>
                      <span>{t("keywords.optic.rows")}</span>
                      <Seg
                        size="sm"
                        label={t("ui.table.rows_per_page")}
                        value={props.pageSize}
                        onChange={(size) => {
                          toPanelTop(panelRef.current);
                          props.onPageSize(size);
                        }}
                        options={SAVED_KEYWORD_PAGE_SIZES.map((size) => ({
                          value: size,
                          label: String(size),
                        }))}
                      />
                    </>
                  ) : null}
                  <Pager
                    page={props.page}
                    pageCount={range.pageCount}
                    onPage={(next) => {
                      toPanelTop(panelRef.current);
                      props.onPage(next);
                    }}
                  />
                </div>
              </footer>
            </>
          )}
        </>
      )}
    </section>
  );
}

/**
 * A new page starts at its first row: when the pager is clicked at the bottom
 * of a long page, bring the panel's top back into view.
 */
function toPanelTop(panel: HTMLElement | null) {
  if (panel && panel.getBoundingClientRect().top < 0) {
    panel.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

/** Every saved keyword in the chosen tags: what the filter sheet narrows. */
function baseRows(
  allRows: SavedKeywordRow[] | undefined,
  tagIds: string[],
): SavedKeywordRow[] | undefined {
  if (!allRows || tagIds.length === 0) return allRows;
  return allRows.filter((row) => matchesSavedKeywordFilters(row, {}, tagIds));
}

function RetryButton({ error }: { error: NonNullable<Props["loadError"]> }) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      disabled={error.retrying}
      onClick={error.retry}
    >
      {error.retrying ? (
        <Spinner size="xs" />
      ) : (
        <ArrowClockwiseIcon aria-hidden />
      )}
      {t("ui.error_boundary.try_again")}
    </button>
  );
}

function LoadingRows() {
  return (
    <div className="o-tbl o-skeleton o-sk-skeleton" aria-hidden>
      {GHOST_WIDTHS.map((width, index) => (
        <div key={index} className="o-row">
          <span className="o-cell o-cb">
            <span className="o-ghost" style={{ width: 16, height: 16 }} />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: `${width}%` }} />
          </span>
          <span className="o-cell">
            <span
              className="o-ghost"
              style={{ width: 52, marginLeft: "auto" }}
            />
          </span>
          <span className="o-cell">
            <span
              className="o-ghost"
              style={{ width: 64, marginLeft: "auto" }}
            />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: 88 }} />
          </span>
        </div>
      ))}
    </div>
  );
}
