import { useMemo, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { MagnifyingGlassMinusIcon, TargetIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  Pager,
  type GridSort,
} from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import type { getSearchPerformanceOpportunities } from "@/serverFunctions/searchPerformance";
import {
  isDefaultOpportunityPositionRange,
  SEARCH_PERFORMANCE_PAGE_SIZES,
  type OpportunityPositionRange,
} from "@/types/schemas/search-performance";
import {
  formatPositionBand,
  formatPositionBandProse,
} from "./PositionRangeControl";
import {
  opportunityColumns,
  type OpportunityRow,
} from "./SearchPerformanceColumns";
import type { DetailSelection } from "./searchPerformanceQueries";
import {
  ErrorStrip,
  Footer,
  LoadingTable,
  Message,
  nextSort,
  sortRows,
} from "./tableParts";

export type OpportunitiesQuery = UseQueryResult<
  Awaited<ReturnType<typeof getSearchPerformanceOpportunities>>
>;

function opportunityValue(row: OpportunityRow, field: string) {
  if (field === "clicks") return row.clicks;
  if (field === "position") return row.position;
  return row.impressions;
}

/** Queries whose best-ranking page sits in the chosen position band, ready to
 *  save or track. */
export function Opportunities({
  query,
  positionRange,
  onResetPositionRange,
  page,
  pageSize,
  onPage,
  onPageSize,
  filtered,
  onClearFilters,
  selected,
  onSelectedChange,
  current,
  onOpen,
}: {
  query: OpportunitiesQuery;
  positionRange: OpportunityPositionRange;
  onResetPositionRange: () => void;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  filtered: boolean;
  onClearFilters: () => void;
  selected: Set<string>;
  onSelectedChange: (next: Set<string>) => void;
  current: DetailSelection | null;
  onOpen: (selection: DetailSelection) => void;
}) {
  const { locale, t } = useLocale();
  const [sort, setSort] = useState<GridSort>({
    field: "impressions",
    dir: "desc",
  });
  const columns = useMemo(() => opportunityColumns(locale), [locale]);
  const data = query.data?.connected ? query.data : null;
  const rows = useMemo(() => data?.rows ?? [], [data]);
  const hasMore = data?.hasMore ?? false;
  const sorted = useMemo(
    () => sortRows(rows, sort, opportunityValue),
    [rows, sort],
  );
  const customRange = !isDefaultOpportunityPositionRange(positionRange);
  const rangeLabel = formatPositionBand(positionRange);

  const error = query.isError ? (
    <ErrorStrip
      error={query.error}
      retrying={query.isFetching}
      onRetry={() => void query.refetch()}
    />
  ) : null;

  if (query.isPending) {
    return <LoadingTable tab="striking" showPosition />;
  }
  if (query.data && !query.data.connected) return null;
  if (!data) return <div className="sp-error-only">{error}</div>;

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const start = (page - 1) * pageSize;
  const pageRows = sorted.slice(start, start + pageSize);

  if (rows.length === 0) {
    return (
      <>
        {error}
        {filtered ? (
          <Message
            icon={MagnifyingGlassMinusIcon}
            title={t("search_performance.optic.no_opps_filtered")}
            actions={
              <>
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={onClearFilters}
                >
                  {t("ui.table.clear_filters")}
                </button>
                {customRange ? (
                  <button
                    type="button"
                    className="o-btn o-btn-quiet o-sm"
                    onClick={onResetPositionRange}
                  >
                    {t("search_performance.optic.reset_position_5_20")}
                  </button>
                ) : null}
              </>
            }
          />
        ) : customRange ? (
          <Message
            icon={MagnifyingGlassMinusIcon}
            title={t("search_performance.optic.no_opps_in_range", {
              range: rangeLabel,
            })}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={onResetPositionRange}
              >
                {t("search_performance.optic.reset_to_5_20")}
              </button>
            }
          />
        ) : (
          <Message
            icon={TargetIcon}
            title={t("search_performance.optic.no_opps_dates")}
          >
            {t("search_performance.optic.no_opps_desc")}
          </Message>
        )}
      </>
    );
  }
  if (pageRows.length === 0) {
    return (
      <>
        {error}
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
      </>
    );
  }

  return (
    <>
      {error}
      <p className="sp-tab-note">
        {t("search_performance.optic.opps_note_range", {
          range: formatPositionBandProse(positionRange),
        })}
      </p>
      <DataGrid
        label={t("search_performance.optic.opportunities")}
        columns={columns}
        rows={pageRows}
        getRowId={(row) => row.query}
        sort={sort}
        onSort={(field) => {
          setSort((currentSort) => nextSort(currentSort, field));
          onPage(1);
        }}
        selection={{ selected, onChange: onSelectedChange }}
        currentRowId={current?.dimension === "query" ? current.key : null}
        onRowOpen={(row) => onOpen({ dimension: "query", key: row.query })}
      />
      <Footer
        range={
          pageCount > 1
            ? hasMore
              ? t("search_performance.optic.opps_top_range_of", {
                  start: fmtInt(start + 1),
                  end: fmtInt(start + pageRows.length),
                  total: fmtInt(rows.length),
                })
              : t("search_performance.optic.opps_range_of", {
                  start: fmtInt(start + 1),
                  end: fmtInt(start + pageRows.length),
                  total: fmtInt(rows.length),
                })
            : hasMore
              ? t("search_performance.optic.opps_top_count", {
                  count: fmtInt(rows.length),
                })
              : t(
                  rows.length === 1
                    ? "search_performance.optic.opps_count_one"
                    : "search_performance.optic.opps_count_many",
                  { count: fmtInt(rows.length) },
                )
        }
        pageSize={pageSize}
        onPageSize={onPageSize}
        showSizes={rows.length > SEARCH_PERFORMANCE_PAGE_SIZES[0]}
        pager={<Pager page={page} pageCount={pageCount} onPage={onPage} />}
        busy={query.isFetching && !query.isPending}
      />
    </>
  );
}
