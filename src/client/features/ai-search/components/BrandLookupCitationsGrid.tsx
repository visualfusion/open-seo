import type { Dispatch, SetStateAction } from "react";
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react";
import { DataGrid, fmtInt, type GridSort } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import {
  pageColumns,
  queryColumns,
  type TopPageRow,
  type TopQueryRow,
} from "./BrandLookupCitationTables";

export function CitationsGridBody({
  total,
  shown,
  onPages,
  isUrlScoped,
  resolvedTarget,
  noun,
  pagePlatforms,
  queryPlatforms,
  targetDomain,
  projectId,
  brand,
  pages,
  queries,
  pagesSort,
  queriesSort,
  onPagesSort,
  onQueriesSort,
  onClearFilters,
}: {
  total: number;
  shown: number;
  onPages: boolean;
  isUrlScoped: boolean;
  resolvedTarget: string;
  noun: { one: string; many: string };
  pagePlatforms: TopPageRow["platform"][];
  queryPlatforms: TopQueryRow["platform"][];
  targetDomain: string | null;
  projectId: string;
  brand: string;
  pages: TopPageRow[];
  queries: TopQueryRow[];
  pagesSort: GridSort;
  queriesSort: GridSort;
  onPagesSort: Dispatch<SetStateAction<GridSort>>;
  onQueriesSort: Dispatch<SetStateAction<GridSort>>;
  onClearFilters: () => void;
}) {
  const { t } = useLocale();
  if (total === 0) {
    return (
      <div className="o-msg o-msg-divider">
        <span className="o-ic">
          <MagnifyingGlassMinusIcon aria-hidden />
        </span>
        <h3>
          {isUrlScoped
            ? onPages
              ? t("brand_lookup.details.empty_pages_scoped", {
                  target: resolvedTarget,
                })
              : t("brand_lookup.details.empty_queries_scoped", {
                  target: resolvedTarget,
                })
            : onPages
              ? t("brand_lookup.details.empty_pages_unscoped")
              : t("brand_lookup.details.empty_queries_unscoped")}
        </h3>
        {isUrlScoped ? (
          <p>
            {t("brand_lookup.details.broaden_scope_desc", {
              noun: noun.many,
            })}
          </p>
        ) : null}
      </div>
    );
  }
  if (shown === 0) {
    return (
      <div className="o-msg o-msg-divider">
        <span className="o-ic">
          <MagnifyingGlassMinusIcon aria-hidden />
        </span>
        <h3>
          {t("brand_lookup.details.no_items_match_filters", {
            noun: noun.many,
          })}
        </h3>
        <p>{t("brand_lookup.details.try_fewer_words")}</p>
        <div className="o-actions">
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={onClearFilters}
          >
            {t("brand_lookup.details.clear_all_filters")}
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      {onPages ? (
        <DataGrid
          label={t("brand_lookup.details.cited_pages_tab")}
          columns={pageColumns({
            showPlatform: pagePlatforms.length > 1,
            targetDomain,
            projectId,
            brand,
            t,
          })}
          rows={pages}
          getRowId={(row) => `${row.platform}:${row.url}`}
          sort={pagesSort}
          onSort={(field) =>
            onPagesSort((current) => ({
              field,
              dir:
                current.field === field && current.dir === "desc"
                  ? "asc"
                  : "desc",
            }))
          }
        />
      ) : (
        <DataGrid
          label={t("brand_lookup.details.prompts_tab")}
          columns={queryColumns({
            showPlatform: queryPlatforms.length > 1,
            projectId,
            brand,
            t,
          })}
          rows={queries}
          getRowId={(row) => `${row.platform}:${row.question}`}
          sort={queriesSort}
          onSort={(field) =>
            onQueriesSort((current) => ({
              field,
              dir:
                current.field === field && current.dir === "desc"
                  ? "asc"
                  : "desc",
            }))
          }
        />
      )}
      <footer className="o-res-foot">
        <span className="o-tnum">
          {shown === total
            ? t("brand_lookup.details.foot_total", {
                total: fmtInt(total),
                noun: total === 1 ? noun.one : noun.many,
              })
            : t("brand_lookup.details.foot_shown_of_total", {
                shown: fmtInt(shown),
                total: fmtInt(total),
                noun: noun.many,
              })}
        </span>
      </footer>
    </>
  );
}
