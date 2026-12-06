import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  WarningIcon,
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  ArrowClockwiseIcon,
  FloppyDiskIcon,
  XIcon,
} from "@phosphor-icons/react";
import { DataGrid, Spinner, type GridColumn } from "@/client/components/optic";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/client/components/ui/sheet";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
  useLocale,
} from "@/client/lib/i18n";
import { safeHttpUrl } from "@/shared/safe-url";
import type { getSearchPerformanceDetail } from "@/serverFunctions/searchPerformance";
import { useSaveQueriesAsKeywords } from "./actions";
import { Performance } from "./Performance";
import {
  displayKey,
  formatCount,
  formatPosition,
  pagePath,
} from "./SearchPerformanceColumns";
import {
  detailQueryOptions,
  type DetailSelection,
  type FilterInput,
} from "./searchPerformanceQueries";
import { TrackRankingsMenu } from "./TrackRankingsMenu";

type RelatedRow = Extract<
  Awaited<ReturnType<typeof getSearchPerformanceDetail>>,
  { connected: true }
>["related"][number];

function relatedColumns(
  dimension: "query" | "page",
  locale: Locale = getCurrentLocale(),
): GridColumn<RelatedRow>[] {
  return [
    {
      id: "key",
      header: getTranslation(
        dimension === "query"
          ? "search_performance.columns.query"
          : "search_performance.columns.page",
        locale,
      ),
      width: "minmax(140px, 1fr)",
      cell: (row) => (
        <span className="sp-key" title={row.key}>
          {dimension === "page" ? pagePath(row.key) : row.key}
        </span>
      ),
    },
    {
      id: "clicks",
      header: getTranslation("search_performance.columns.clicks", locale),
      width: "72px",
      align: "end",
      cell: (row) => formatCount(row.clicks, locale),
    },
    {
      id: "impressions",
      header: getTranslation("search_performance.columns.impressions", locale),
      width: "104px",
      align: "end",
      hideBelow: 440,
      cell: (row) => formatCount(row.impressions, locale),
    },
    {
      id: "position",
      header: getTranslation("search_performance.columns.position", locale),
      width: "84px",
      align: "end",
      help: getTranslation(
        "search_performance.optic.drawer_position_help",
        locale,
      ),
      cell: (row) => formatPosition(row.position),
    },
  ];
}

function DetailLoading() {
  const { t } = useLocale();
  return (
    <div className="sp-drawer-wait" aria-busy>
      <div className="sp-tiles sp-compact" aria-hidden>
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="sp-tile sp-tile-ghost">
            <span className="o-ghost" style={{ width: 72, height: 6 }} />
            <span className="o-ghost" style={{ width: 56, height: 14 }} />
            <span className="o-ghost" style={{ width: 40, height: 6 }} />
          </div>
        ))}
      </div>
      <div className="sp-chart-wrap">
        <div className="o-load-line sp-load-inline" role="status">
          <Spinner />
          <span>{t("search_performance.optic.loading_from_gsc")}</span>
        </div>
        <span className="o-ghost sp-chart-ghost" />
      </div>
    </div>
  );
}

function DetailBody({
  projectId,
  selection,
  filterInput,
  isWeb,
  onOpenRelated,
}: {
  projectId: string;
  selection: DetailSelection;
  filterInput: FilterInput;
  isWeb: boolean;
  onOpenRelated: (selection: DetailSelection) => void;
}) {
  const { locale, t } = useLocale();
  const query = useQuery(detailQueryOptions(projectId, selection, filterInput));
  const isQuery = selection.dimension === "query";
  const relatedDimension = isQuery ? "page" : "query";

  if (query.isPending) return <DetailLoading />;
  if (query.isError) {
    return (
      <div className="o-msg o-compact" role="alert">
        <span className="o-ic o-bad">
          <WarningIcon aria-hidden />
        </span>
        <h3>
          {t(
            isQuery
              ? "search_performance.optic.could_not_load_query"
              : "search_performance.optic.could_not_load_page",
          )}
        </h3>
        <p>
          {getStandardErrorMessage(
            query.error,
            t("search_performance.optic.gsc_no_response"),
          )}
        </p>
        <div className="o-actions">
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? (
              <Spinner size="xs" />
            ) : (
              <ArrowClockwiseIcon aria-hidden />
            )}
            {t("ui.error_boundary.try_again")}
          </button>
        </div>
      </div>
    );
  }
  // A dead grant: the page shows the connect state on its next load.
  if (!query.data.connected) return null;
  const detail = query.data;

  return (
    <>
      <Performance
        totals={detail.totals}
        prevTotals={detail.prevTotals}
        trend={detail.trend}
        prevTrend={detail.prevTrend}
        showPosition={isWeb}
        initialMetrics={isWeb ? ["clicks", "position"] : ["clicks"]}
        compact
      />
      {isWeb ? (
        <div className="sp-related">
          <div className="sp-related-head">
            <h3 className="o-sub-title">
              {t(
                isQuery
                  ? "search_performance.optic.pages_ranking_for_query"
                  : "search_performance.optic.queries_page_ranks_for",
              )}
            </h3>
            {detail.related.length > 0 ? (
              <span className="o-hint">
                {t("search_performance.optic.top_by_clicks", {
                  count: detail.related.length,
                })}
              </span>
            ) : null}
          </div>
          {detail.related.length === 0 ? (
            <p className="sp-related-empty">
              {t(
                isQuery
                  ? "search_performance.optic.no_pages_for_query"
                  : "search_performance.optic.no_queries_for_page",
              )}
            </p>
          ) : (
            <DataGrid
              label={t(
                isQuery
                  ? "search_performance.optic.pages_ranking_for_query"
                  : "search_performance.optic.queries_page_ranks_for",
              )}
              columns={relatedColumns(relatedDimension, locale)}
              rows={detail.related}
              getRowId={(row) => row.key}
              onRowOpen={(row) =>
                onOpenRelated({ dimension: relatedDimension, key: row.key })
              }
            />
          )}
        </div>
      ) : null}
    </>
  );
}

function QueryActions({
  projectId,
  query,
}: {
  projectId: string;
  query: string;
}) {
  const { t } = useLocale();
  const save = useSaveQueriesAsKeywords(projectId);
  return (
    <footer className="sp-drawer-foot">
      <button
        type="button"
        className="o-btn o-btn-secondary o-sm"
        disabled={save.isPending}
        onClick={() => save.mutate([query])}
      >
        {save.isPending ? (
          <Spinner size="xs" />
        ) : (
          <FloppyDiskIcon aria-hidden />
        )}
        {t("search_performance.optic.save_as_keyword")}
      </button>
      <TrackRankingsMenu
        projectId={projectId}
        queries={[query]}
        trigger="button"
      />
    </footer>
  );
}

/**
 * One query or page: its numbers and daily chart against the previous
 * period, and the pages that rank for the query (or the queries the page
 * ranks for). A related row opens in place, with a way back.
 */
function DrawerContent({
  projectId,
  selection,
  filterInput,
  isWeb,
  periodLabel,
}: {
  projectId: string;
  selection: DetailSelection;
  filterInput: FilterInput;
  isWeb: boolean;
  periodLabel: string;
}) {
  const { t } = useLocale();
  const [trail, setTrail] = useState<DetailSelection[]>([]);
  const shown = trail.at(-1) ?? selection;
  const previous =
    trail.length > 1 ? trail.at(-2) : trail.length === 1 ? selection : null;
  const isPage = shown.dimension === "page";
  const href = isPage ? safeHttpUrl(shown.key) : null;
  const dimensionLabel = t(
    isPage
      ? "search_performance.columns.page"
      : "search_performance.columns.query",
  );

  return (
    <>
      <header className="sp-drawer-head">
        <div className="sp-drawer-nav">
          {previous ? (
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm sp-back"
              onClick={() => setTrail((current) => current.slice(0, -1))}
              title={previous.key}
            >
              <ArrowLeftIcon aria-hidden />
              <span className="sp-back-t">
                {previous.dimension === "page"
                  ? pagePath(previous.key)
                  : previous.key}
              </span>
            </button>
          ) : (
            <SheetDescription className="sp-eyebrow">
              {dimensionLabel} · {periodLabel}
            </SheetDescription>
          )}
          <SheetClose
            render={
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm o-icon-btn"
                aria-label={t("common.close")}
              />
            }
          >
            <XIcon aria-hidden />
          </SheetClose>
        </div>
        {previous ? (
          <SheetDescription className="sp-eyebrow">
            {dimensionLabel} · {periodLabel}
          </SheetDescription>
        ) : null}
        <SheetTitle className="sp-drawer-title">
          {href ? (
            <a href={href} target="_blank" rel="noreferrer" title={shown.key}>
              <span>{displayKey(shown.key)}</span>
              <ArrowSquareOutIcon aria-hidden />
            </a>
          ) : (
            shown.key
          )}
        </SheetTitle>
      </header>
      <div className="sp-drawer-body">
        <DetailBody
          // A fresh chart per item, so its metric toggles start over.
          key={`${shown.dimension}:${shown.key}`}
          projectId={projectId}
          selection={shown}
          filterInput={filterInput}
          isWeb={isWeb}
          onOpenRelated={(next) => setTrail((current) => [...current, next])}
        />
      </div>
      {shown.dimension === "query" ? (
        <QueryActions projectId={projectId} query={shown.key} />
      ) : null}
    </>
  );
}

export function DetailDrawer({
  projectId,
  selection,
  filterInput,
  isWeb,
  periodLabel,
  onClose,
}: {
  projectId: string;
  selection: DetailSelection | null;
  filterInput: FilterInput;
  isWeb: boolean;
  /** "Last 28 days" */
  periodLabel: string;
  onClose: () => void;
}) {
  // Focus starts on the drawer, not on a metric toggle inside it.
  const focusRef = useRef<HTMLDivElement>(null);
  // The last item stays in the drawer while it slides closed.
  const [last, setLast] = useState(selection);
  if (selection && selection !== last) setLast(selection);
  const shown = selection ?? last;
  return (
    <Sheet
      open={selection !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        showCloseButton={false}
        initialFocus={focusRef}
        className="o-area-search-performance sp-drawer o-thick"
      >
        <div ref={focusRef} tabIndex={-1} className="sp-drawer-focus" />
        {shown ? (
          <DrawerContent
            // Opening another row starts a new trail.
            key={`${shown.dimension}:${shown.key}`}
            projectId={projectId}
            selection={shown}
            filterInput={filterInput}
            isWeb={isWeb}
            periodLabel={periodLabel}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
