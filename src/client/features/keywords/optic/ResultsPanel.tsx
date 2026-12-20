import { useMemo } from "react";
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  KEYWORD_RESEARCH_PAGE_SIZES,
  useKeywordResearchPagination,
} from "@/client/features/keywords/page/KeywordResearchPagination";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import {
  copyLines,
  ExportMenu,
  fmtInt,
  Pager,
  Seg,
} from "@/client/components/optic";
import { useMoney } from "@/client/lib/useMoney";
import { KeywordTable } from "./KeywordTable";
import {
  bestFilterToRemove,
  clearGroup,
  FilterControls,
  useFilterValues,
} from "./Filters";

type Props = {
  controller: KeywordResearchControllerState;
  onResearch: (keyword: string) => void;
};

/** Keyword ideas: filters, the table, and its pages. */
export function ResultsPanel({ controller, onResearch }: Props) {
  const { t } = useLocale();
  const { filteredRows, rows, activeFilterCount } = controller;
  const pagination = useKeywordResearchPagination(filteredRows);
  const filtered = activeFilterCount > 0;

  return (
    <section
      className="o-panel o-results o-thick o-cast"
      aria-labelledby="res-title"
    >
      <header className="o-res-head">
        <h2 className="o-panel-title" id="res-title">
          {t("keywords.optic.keyword_ideas")}
          <span className="o-count">
            {filtered
              ? t("keywords.optic.count_of", {
                  count: fmtInt(filteredRows.length),
                  total: fmtInt(rows.length),
                })
              : fmtInt(rows.length)}
          </span>
        </h2>
        <FilterControls controller={controller} />
        <span className="o-grow" />
        <ResultsExport controller={controller} />
      </header>
      {filteredRows.length === 0 ? (
        <NoMatches controller={controller} />
      ) : (
        <>
          <KeywordTable
            controller={controller}
            pageRows={pagination.pageRows}
            onResearch={onResearch}
          />
          <footer className="o-res-foot">
            <span className="o-tnum">
              {pagination.pageRange.pageCount > 1
                ? t("keywords.optic.range_keywords", {
                    start: fmtInt(pagination.pageRange.start),
                    end: fmtInt(pagination.pageRange.end),
                    total: fmtInt(filteredRows.length),
                  })
                : t("keywords.optic.total_keywords", {
                    count: fmtInt(filteredRows.length),
                  })}
            </span>
            <div className="o-right">
              {filteredRows.length > KEYWORD_RESEARCH_PAGE_SIZES[0] ? (
                <>
                  <span className="o-rows-label">
                    {t("keywords.optic.rows")}
                  </span>
                  <Seg
                    size="sm"
                    label={t("ui.table.rows_per_page")}
                    value={pagination.pageSize}
                    onChange={(size) => pagination.setPageSize(size)}
                    options={KEYWORD_RESEARCH_PAGE_SIZES.map((size) => ({
                      value: size,
                      label: String(size),
                    }))}
                  />
                </>
              ) : null}
              <Pager
                page={pagination.page}
                pageCount={pagination.pageRange.pageCount}
                onPage={pagination.setPage}
              />
            </div>
          </footer>
        </>
      )}
    </section>
  );
}

function ResultsExport({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  const count = controller.filteredRows.length;
  return (
    <ExportMenu
      disabled={count === 0}
      label={
        controller.activeFilterCount > 0
          ? t("keywords.optic.export_filtered_keywords", {
              count: fmtInt(count),
            })
          : t("keywords.optic.export_all_keywords", { count: fmtInt(count) })
      }
      onExport={controller.exportAll}
      onCopy={() =>
        void copyLines(controller.filteredRows.map((row) => row.keyword))
      }
      copyLabel={t("saved_keywords.bulk.copy_keywords")}
    />
  );
}

function NoMatches({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  const values = useFilterValues(controller);
  const money = useMoney();
  const best = useMemo(
    () => bestFilterToRemove(controller.rows, values, t, money),
    [controller.rows, values, t, money],
  );
  return (
    <div className="o-msg o-msg-divider">
      <span className="o-ic">
        <MagnifyingGlassMinusIcon aria-hidden />
      </span>
      <h3>{t("keywords.optic.no_matches_title")}</h3>
      <p>
        {best
          ? best.gain === 1
            ? t("keywords.optic.remove_filter_brings_back_one", {
                label: best.label,
              })
            : t("keywords.optic.remove_filter_brings_back_many", {
                label: best.label,
                count: fmtInt(best.gain),
              })
          : t("keywords.optic.no_matches_desc")}
      </p>
      <div className="o-actions">
        {best ? (
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={() => clearGroup(controller, best.group)}
          >
            {t("saved_keywords.details.remove_value", { v1: best.label })}
          </button>
        ) : null}
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          onClick={controller.resetFilters}
        >
          {t("keywords.optic.clear_all_filters")}
        </button>
      </div>
    </div>
  );
}
