import { useGridRows } from "@/client/components/optic/useGridRows";
import { useRef } from "react";
import {
  ArrowDownIcon,
  CopyIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import type { KeywordResearchDisplayRow } from "@/client/features/keywords/groupSharedVolumeRows";
import type { SortField } from "@/client/features/keywords/components";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import {
  Checkbox,
  Difficulty,
  fmtDecimal,
  fmtInt,
  IntentLabel,
  Spinner,
} from "@/client/components/optic";
import { copyLines } from "@/client/components/optic";
import { cpcHelp, formatUsd, type Money } from "@/client/lib/money";
import { useMoney } from "@/client/lib/useMoney";

const SORT_LABEL_KEYS: Record<SortField, string> = {
  keyword: "keywords.results.table.columns.keyword",
  searchVolume: "keywords.results.table.columns.volume",
  keywordDifficulty: "keywords.results.filters.difficulty",
  cpc: "keywords.results.table.columns.cpc",
  competition: "keywords.overview.competition",
};

export function KeywordHeaderSkeleton() {
  const { t } = useLocale();
  return (
    <div className="o-thead">
      <span className="o-cell o-cb">
        <span className="o-ghost" style={{ width: 16, height: 16 }} />
      </span>
      <span className="o-th o-static">{t(SORT_LABEL_KEYS.keyword)}</span>
      <span className="o-th o-static o-num">
        {t(SORT_LABEL_KEYS.searchVolume)}
      </span>
      <span className="o-th o-static o-num">
        {t(SORT_LABEL_KEYS.keywordDifficulty)}
      </span>
      <span className="o-th o-static o-num o-c-cpc">
        {t(SORT_LABEL_KEYS.cpc)}
      </span>
      <span className="o-th o-static o-num o-c-comp">
        {t(SORT_LABEL_KEYS.competition)}
      </span>
      <span className="o-th o-static o-c-intent">Intent</span>
      <span className="o-c-act" />
    </div>
  );
}

export function KeywordTable({
  controller,
  pageRows,
  onResearch,
}: {
  controller: KeywordResearchControllerState;
  pageRows: KeywordResearchDisplayRow[];
  onResearch: (keyword: string) => void;
}) {
  const { t } = useLocale();
  const {
    selectedRows,
    setSelectedRows,
    overviewKeyword,
    sortField,
    sortDir,
    toggleSort,
  } = controller;
  const money = useMoney();
  const anchor = useRef<string | null>(null);

  const {
    bodyRef,
    focusIndex,
    setFocusIndex,
    onFocus,
    navigateRows,
    renderRows,
  } = useGridRows(pageRows, true);
  const serpLoadingKeyword = controller.serpLoading
    ? controller.activeSerpKeyword
    : null;

  const pageKeys = pageRows.map((row) => row.keyword);
  const selectedOnPage = pageKeys.filter((key) => selectedRows.has(key)).length;
  const allOnPage = selectedOnPage > 0 && selectedOnPage === pageKeys.length;

  const toggleRow = (keyword: string, checked: boolean, shift: boolean) => {
    const next = new Set(selectedRows);
    const from = anchor.current ? pageKeys.indexOf(anchor.current) : -1;
    const to = pageKeys.indexOf(keyword);
    if (shift && from >= 0 && to >= 0) {
      const [a, b] = from < to ? [from, to] : [to, from];
      for (const key of pageKeys.slice(a, b + 1)) {
        if (checked) next.add(key);
        else next.delete(key);
      }
    } else if (checked) next.add(keyword);
    else next.delete(keyword);
    anchor.current = keyword;
    setSelectedRows(next);
  };

  const header = (field: SortField, extra = "", help?: string) => {
    const sorted = sortField === field;
    return (
      <button
        type="button"
        className={`o-th ${field === "keyword" ? "" : "o-num"} ${extra}`}
        aria-sort={
          sorted ? (sortDir === "asc" ? "ascending" : "descending") : undefined
        }
        onClick={() => toggleSort(field)}
        title={help}
      >
        {field === "keyword" ? (
          <>
            {t(SORT_LABEL_KEYS[field])}
            <ArrowDownIcon aria-hidden />
          </>
        ) : (
          <>
            <ArrowDownIcon aria-hidden />
            {t(SORT_LABEL_KEYS[field])}
          </>
        )}
      </button>
    );
  };

  return (
    <div
      className="o-tbl"
      role="table"
      aria-label={t("keywords.optic.keyword_ideas")}
      aria-rowcount={pageRows.length + 1}
    >
      <div className="o-thead" role="row">
        <span className="o-cell o-cb" role="columnheader">
          <Checkbox
            label={
              allOnPage
                ? t("keywords.optic.clear_page_selection")
                : t("keywords.optic.select_page_keywords")
            }
            checked={allOnPage}
            indeterminate={selectedOnPage > 0 && !allOnPage}
            onChange={() => {
              const next = new Set(selectedRows);
              for (const key of pageKeys) {
                if (allOnPage) next.delete(key);
                else next.add(key);
              }
              setSelectedRows(next);
            }}
          />
        </span>
        <span role="columnheader">{header("keyword")}</span>
        <span role="columnheader">
          {header("searchVolume", "", t("keywords.optic.avg_monthly_searches"))}
        </span>
        <span role="columnheader">
          {header("keywordDifficulty", "", t("keywords.optic.kd_help"))}
        </span>
        <span role="columnheader" className="o-c-cpc">
          {header("cpc", "", cpcHelp(money))}
        </span>
        <span role="columnheader" className="o-c-comp">
          {header("competition", "", t("keywords.optic.competition_help"))}
        </span>
        <span role="columnheader" className="o-c-intent">
          <span className="o-th o-static">
            {t("keywords.results.table.columns.intent")}
          </span>
        </span>
        <span role="columnheader" className="o-c-act">
          <span className="o-sr">{t("keywords.optic.actions")}</span>
        </span>
      </div>
      <div
        ref={bodyRef}
        className="o-tbody"
        role="rowgroup"
        onFocus={onFocus}
        onKeyDown={(event) => {
          if (
            event.target instanceof HTMLButtonElement ||
            event.target instanceof HTMLInputElement
          )
            return;
          const row = pageRows[focusIndex];
          if (event.key === " " && row) {
            event.preventDefault();
            toggleRow(
              row.keyword,
              !selectedRows.has(row.keyword),
              event.shiftKey,
            );
          } else if (event.key === "Enter" && row) {
            event.preventDefault();
            controller.handleRowClick(row);
          } else navigateRows(event);
        }}
      >
        {renderRows((row, index) => (
          <KeywordRow
            key={`row-${row.keyword}`}
            row={row}
            money={money}
            index={index}
            focusable={index === focusIndex}
            current={overviewKeyword?.keyword === row.keyword}
            checked={selectedRows.has(row.keyword)}
            serpLoading={serpLoadingKeyword === row.keyword}
            onToggle={(checked, shift) =>
              toggleRow(row.keyword, checked, shift)
            }
            onOpen={() => {
              setFocusIndex(index);
              controller.handleRowClick(row);
            }}
            onResearch={() => onResearch(row.keyword)}
          />
        ))}
      </div>
    </div>
  );
}

function KeywordRow({
  row,
  money,
  index,
  focusable,
  current,
  checked,
  serpLoading,
  onToggle,
  onOpen,
  onResearch,
}: {
  row: KeywordResearchDisplayRow;
  money: Money;
  index: number;
  focusable: boolean;
  current: boolean;
  checked: boolean;
  serpLoading: boolean;
  onToggle: (checked: boolean, shift: boolean) => void;
  onOpen: () => void;
  onResearch: () => void;
}) {
  const { t } = useLocale();
  const child = row.parentKeyword !== null;
  return (
    <div
      className="o-row"
      role="row"
      tabIndex={focusable ? 0 : -1}
      data-row-index={index}
      aria-rowindex={index + 2}
      aria-current={current ? "true" : undefined}
      aria-selected={checked}
      data-checked={checked ? "" : undefined}
      onClick={(event) => {
        if (event.shiftKey) {
          // Shift-click on the row extends the checkbox selection, like a list.
          onToggle(!checked, true);
          return;
        }
        onOpen();
      }}
    >
      <i className="o-row-lens" aria-hidden />
      <span className="o-cell o-cb" role="cell">
        <Checkbox
          label={t("keywords.optic.select_keyword", { keyword: row.keyword })}
          checked={checked}
          onChange={(next, event) => onToggle(next, event.shiftKey)}
        />
      </span>
      <span className="o-cell" role="cell">
        <span
          className={child ? "o-kw o-child" : "o-kw"}
          title={
            child
              ? t("keywords.optic.shared_volume_tooltip", {
                  keyword: row.keyword,
                  parent: row.parentKeyword ?? "",
                })
              : row.keyword
          }
        >
          <span>{row.keyword}</span>
          {serpLoading ? (
            <Spinner size="xs" label={t("keywords.optic.loading_serp")} />
          ) : null}
        </span>
      </span>
      <span className="o-cell o-num" role="cell">
        {child ? (
          <span className="o-shared">{t("keywords.optic.shared")}</span>
        ) : (
          fmtInt(row.searchVolume)
        )}
      </span>
      <span className="o-cell o-num" role="cell">
        <Difficulty value={row.keywordDifficulty} />
      </span>
      <span className="o-cell o-num o-c-cpc" role="cell">
        {child ? null : row.cpc == null ? (
          <span className="o-nil">–</span>
        ) : (
          formatUsd(row.cpc, money)
        )}
      </span>
      <span className="o-cell o-num o-c-comp" role="cell">
        {child ? null : row.competition == null ? (
          <span className="o-nil">–</span>
        ) : (
          fmtDecimal(row.competition)
        )}
      </span>
      <span className="o-cell o-c-intent" role="cell">
        {row.intent === "unknown" ? (
          <span className="o-nil">–</span>
        ) : (
          <IntentLabel intent={row.intent} />
        )}
      </span>
      <span className="o-cell o-act o-c-act" role="cell">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm o-icon-btn"
          aria-label={t("keywords.optic.research_aria", {
            keyword: row.keyword,
          })}
          title={t("keywords.optic.research_new_tab")}
          tabIndex={-1}
          onClick={(event) => {
            event.stopPropagation();
            onResearch();
          }}
        >
          <MagnifyingGlassIcon aria-hidden />
        </button>
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm o-icon-btn"
          aria-label={t("keywords.optic.copy_aria", { keyword: row.keyword })}
          title={t("keywords.optic.copy_keyword")}
          tabIndex={-1}
          onClick={(event) => {
            event.stopPropagation();
            void copyLines([row.keyword]);
          }}
        >
          <CopyIcon aria-hidden />
        </button>
      </span>
    </div>
  );
}
