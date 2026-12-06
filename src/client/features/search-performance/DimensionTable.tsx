import { useMemo, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  Spinner,
  type GridSort,
} from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import type { getSearchPerformanceTable } from "@/serverFunctions/searchPerformance";
import {
  dimensionColumns,
  type SearchPerformanceTableRow,
} from "./SearchPerformanceColumns";
import type { DetailSelection } from "./searchPerformanceQueries";
import {
  ErrorStrip,
  Footer,
  GhostRows,
  Message,
  nextSort,
  OpenPager,
  sortRows,
} from "./tableParts";

export type TableQuery = UseQueryResult<
  Awaited<ReturnType<typeof getSearchPerformanceTable>>
>;

function dimensionValue(row: SearchPerformanceTableRow, field: string) {
  if (field === "change")
    return row.prevClicks === null ? null : row.clicks - row.prevClicks;
  if (field === "impressions") return row.impressions;
  if (field === "ctr") return row.ctr;
  if (field === "position") return row.position;
  return row.clicks;
}

/** One page of the Queries or Pages table, paged by the server. */
export function DimensionTable({
  dimension,
  showPosition,
  query,
  page,
  pageSize,
  onPage,
  onPageSize,
  filtered,
  onClearFilters,
  current,
  onOpen,
}: {
  dimension: "query" | "page";
  showPosition: boolean;
  query: TableQuery;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  filtered: boolean;
  onClearFilters: () => void;
  current: DetailSelection | null;
  onOpen: (selection: DetailSelection) => void;
}) {
  const { locale, t } = useLocale();
  const [sort, setSort] = useState<GridSort>({ field: "clicks", dir: "desc" });
  const columns = useMemo(
    () => dimensionColumns(dimension, showPosition, locale),
    [dimension, showPosition, locale],
  );
  const data = query.data?.connected ? query.data : null;
  const rows = useMemo(
    () => (data ? sortRows(data.rows, sort, dimensionValue) : []),
    [data, sort],
  );

  const error = query.isError ? (
    <ErrorStrip
      error={query.error}
      retrying={query.isFetching}
      onRetry={() => void query.refetch()}
    />
  ) : null;

  if (query.isPending) {
    return (
      <>
        <div className="o-load-line sp-load-line" role="status">
          <Spinner />
          <span>
            {t(
              dimension === "query"
                ? "search_performance.optic.loading_queries"
                : "search_performance.optic.loading_pages",
            )}
          </span>
        </div>
        <GhostRows cols={showPosition ? 5 : 4} />
      </>
    );
  }
  // The grant died after the report loaded: the page shows the connect
  // state on its next load.
  if (query.data && !query.data.connected) return null;
  if (!data) return <div className="sp-error-only">{error}</div>;

  const isPastEnd = page > 1 && rows.length === 0 && !query.isPlaceholderData;
  if (rows.length === 0) {
    return (
      <>
        {error}
        {isPastEnd ? (
          <Message
            icon={MagnifyingGlassMinusIcon}
            title={t("search_performance.optic.past_end")}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={() => onPage(1)}
              >
                {t("search_performance.optic.go_first_page")}
              </button>
            }
          />
        ) : filtered ? (
          <Message
            icon={MagnifyingGlassMinusIcon}
            title={t(
              dimension === "query"
                ? "search_performance.optic.no_queries_filtered"
                : "search_performance.optic.no_pages_filtered",
            )}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={onClearFilters}
              >
                {t("ui.table.clear_filters")}
              </button>
            }
          />
        ) : (
          <Message
            icon={MagnifyingGlassMinusIcon}
            title={t(
              dimension === "query"
                ? "search_performance.optic.no_queries_dates"
                : "search_performance.optic.no_pages_dates",
            )}
          >
            {t("search_performance.optic.new_site_wait")}
          </Message>
        )}
      </>
    );
  }

  const start = (page - 1) * pageSize + 1;
  // Search Console pages rows by clicks; another sort only reorders this page.
  const resorted =
    (page > 1 || data.hasNextPage) &&
    !(sort.field === "clicks" && sort.dir === "desc");
  const end = start + rows.length - 1;
  const rangeText =
    data.totalCount === null
      ? t(
          dimension === "query"
            ? "search_performance.optic.dim_range_open_queries"
            : "search_performance.optic.dim_range_open_pages",
          { start: fmtInt(start), end: fmtInt(end) },
        )
      : data.totalCount > rows.length
        ? t(
            dimension === "query"
              ? "search_performance.optic.dim_range_of_queries"
              : "search_performance.optic.dim_range_of_pages",
            {
              start: fmtInt(start),
              end: fmtInt(end),
              total: fmtInt(data.totalCount),
            },
          )
        : t(
            dimension === "query"
              ? data.totalCount === 1
                ? "search_performance.optic.dim_count_query_one"
                : "search_performance.optic.dim_count_query_many"
              : data.totalCount === 1
                ? "search_performance.optic.dim_count_page_one"
                : "search_performance.optic.dim_count_page_many",
            { total: fmtInt(data.totalCount) },
          );
  return (
    <>
      {error}
      <DataGrid
        label={t(
          dimension === "query"
            ? "search_performance.tabs.queries"
            : "search_performance.tabs.pages",
        )}
        columns={columns}
        rows={rows}
        getRowId={(row) => row.key}
        sort={sort}
        onSort={(field) =>
          setSort((currentSort) => nextSort(currentSort, field))
        }
        currentRowId={current?.dimension === dimension ? current.key : null}
        onRowOpen={(row) => onOpen({ dimension, key: row.key })}
      />
      <Footer
        range={`${rangeText}${resorted ? t("search_performance.optic.sorted_within_page") : ""}`}
        pageSize={pageSize}
        onPageSize={onPageSize}
        showSizes={page > 1 || data.hasNextPage}
        pager={
          <OpenPager page={page} hasNext={data.hasNextPage} onPage={onPage} />
        }
        busy={query.isFetching}
      />
    </>
  );
}
