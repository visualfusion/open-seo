import { useMemo, useState } from "react";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { sort } from "remeda";
import {
  DataGrid,
  Seg,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import { LocalScanStatus } from "@/shared/local-seo";
import { useLocale } from "@/client/lib/i18n";
import type { getLocalTracker } from "@/serverFunctions/local-seo";
import { HistoryMatrix } from "./LocalHistoryMatrix";
import { checkDay, checkTime, rankBand } from "./LocalParts";

type TrackerData = Awaited<ReturnType<typeof getLocalTracker>>;
type Scan = TrackerData["scans"][number];
type KeywordRow = TrackerData["keywords"][number] & {
  latest: Scan | undefined;
};

/** A keyword's newest scan with results, or its newest scan. */
export function latestKeywordScan(scans: Scan[], keywordId: string) {
  const keywordScans = scans.filter((scan) => scan.keywordId === keywordId);
  return (
    keywordScans.find((scan) => (scan.summary?.completed ?? 0) > 0) ??
    keywordScans[0]
  );
}

type SortField = "keyword" | "averageRank" | "top3" | "found";

function isSortField(field: string): field is SortField {
  return (
    field === "keyword" ||
    field === "averageRank" ||
    field === "top3" ||
    field === "found"
  );
}

const SORT_VALUE: Record<
  Exclude<SortField, "keyword">,
  (row: KeywordRow) => number | string | null | undefined
> = {
  averageRank: (row) => row.latest?.summary?.averageRank,
  top3: (row) => row.latest?.summary?.top3Percent,
  found: (row) => row.latest?.summary?.found,
};

/**
 * Every tracked keyword with how it ranks across the area, latest check or
 * history. Picking a row (or a past check) opens it in the overview above.
 */
export function LocalKeywordsTable({
  data,
  history,
  onHistoryChange,
  selectedKeywordId,
  selectedScanId,
  onSelect,
  onManage,
}: {
  data: TrackerData;
  history: boolean;
  /** Null while there is only one finished check. */
  onHistoryChange: ((history: boolean) => void) | null;
  selectedKeywordId?: string;
  selectedScanId?: string;
  onSelect: (keywordId: string, scanId?: string) => void;
  onManage: (() => void) | null;
}) {
  const { t } = useLocale();
  const { keywords, scans } = data;
  const rows = useMemo(
    () =>
      keywords.map((keyword) => ({
        ...keyword,
        latest: latestKeywordScan(scans, keyword.id),
      })),
    [keywords, scans],
  );
  // The check most rows show. A row whose results come from another check
  // says so, since the overview's date doesn't cover it.
  const newestCheckId = scans.find(
    (scan) => (scan.summary?.completed ?? 0) > 0,
  )?.checkId;
  return (
    <section
      className="o-panel o-results o-thick o-cast"
      aria-labelledby="ls-keywords-title"
    >
      <header className="o-res-head">
        <h2 className="o-panel-title" id="ls-keywords-title">
          {t("local_seo.keywords_label")}
          <span className="o-count">{keywords.length}</span>
        </h2>
        {onHistoryChange ? (
          <Seg
            size="sm"
            label={t("local_seo.keywords_view")}
            value={history ? "history" : "latest"}
            onChange={(value) => onHistoryChange(value === "history")}
            options={[
              { value: "latest", label: t("local_seo.latest_view") },
              { value: "history", label: t("local_seo.history_view") },
            ]}
          />
        ) : null}
        {history ? (
          <span className="o-hint">
            {t("local_seo.avg_rank_per_check_hint")}
          </span>
        ) : null}
        <span className="o-grow" />
        {/* Disabled, not hidden, while a check runs, so the header stays put. */}
        <button
          type="button"
          className="o-btn o-btn-secondary o-sm"
          disabled={!onManage}
          title={onManage ? undefined : t("local_seo.wait_for_check")}
          onClick={() => onManage?.()}
        >
          <PencilSimpleIcon aria-hidden />
          {t("local_seo.edit_keywords")}
        </button>
      </header>
      {history ? (
        <HistoryMatrix
          data={data}
          rows={rows}
          selectedKeywordId={selectedKeywordId}
          selectedScanId={selectedScanId}
          onSelect={onSelect}
        />
      ) : (
        <LatestTable
          rows={rows}
          newestCheckId={newestCheckId}
          selectedKeywordId={selectedKeywordId}
          onSelect={onSelect}
        />
      )}
    </section>
  );
}

function LatestTable({
  rows,
  newestCheckId,
  selectedKeywordId,
  onSelect,
}: {
  rows: KeywordRow[];
  newestCheckId: string | undefined;
  selectedKeywordId?: string;
  onSelect: (keywordId: string) => void;
}) {
  const { locale, t } = useLocale();
  const [sortState, setSortState] = useState<GridSort & { field: SortField }>({
    field: "keyword",
    dir: "asc",
  });
  const sorted = useMemo(() => {
    const { field } = sortState;
    const direction = sortState.dir === "asc" ? 1 : -1;
    if (field === "keyword")
      return sort(
        rows,
        (a, b) => a.keyword.localeCompare(b.keyword, locale) * direction,
      );
    const value = SORT_VALUE[field];
    // Unchecked keywords stay at the bottom either way.
    return sort(rows, (a, b) => {
      const left = value(a);
      const right = value(b);
      if (left == null) return right == null ? 0 : 1;
      if (right == null) return -1;
      return (left < right ? -1 : left > right ? 1 : 0) * direction;
    });
  }, [rows, sortState, locale]);

  const columns: GridColumn<KeywordRow>[] = [
    {
      id: "keyword",
      header: t("local_seo.keywords_table.keyword"),
      // Stops growing, so the numbers sit next to the keywords on wide screens.
      width: "minmax(200px, 440px)",
      sortable: true,
      cell: (row) => (
        <span className="o-kw">
          <span title={row.keyword}>{row.keyword}</span>
          <ScanNote scan={row.latest} newestCheckId={newestCheckId} />
        </span>
      ),
    },
    {
      id: "averageRank",
      header: t("local_seo.keywords_table.avg_rank"),
      width: "112px",
      align: "end",
      sortable: true,
      help: t("local_seo.avg_rank_help"),
      cell: (row) => <RankValue value={row.latest?.summary?.averageRank} />,
    },
    {
      id: "top3",
      header: t("local_seo.in_top_3_col"),
      width: "128px",
      align: "end",
      sortable: true,
      help: t("local_seo.top3_help"),
      cell: (row) =>
        row.latest?.summary?.top3Percent == null ? (
          <span className="o-nil">–</span>
        ) : (
          <Share percent={row.latest.summary.top3Percent} />
        ),
    },
    {
      id: "found",
      header: t("local_seo.found_at"),
      width: "120px",
      align: "end",
      sortable: true,
      help: t("local_seo.found_at_help"),
      hideBelow: 520,
      cell: (row) =>
        row.latest?.summary ? (
          <span>
            {row.latest.summary.found}
            <span className="o-ls-of">
              {t("local_seo.of_total_inline", {
                total: row.latest.summary.completed,
              })}
            </span>
          </span>
        ) : (
          <span className="o-nil">–</span>
        ),
    },
  ];

  if (rows.length === 0) return null;
  return (
    <DataGrid
      virtualize
      label={t("local_seo.tracked_keywords")}
      columns={columns}
      rows={sorted}
      getRowId={(row) => row.id}
      sort={sortState}
      onSort={(field) => {
        if (!isSortField(field)) return;
        setSortState((current) =>
          current.field === field
            ? { field, dir: current.dir === "asc" ? "desc" : "asc" }
            : // Ranks read best first; the rest read biggest first.
              {
                field,
                dir:
                  field === "averageRank" || field === "keyword"
                    ? "asc"
                    : "desc",
              },
        );
      }}
      currentRowId={selectedKeywordId}
      onRowOpen={(row) => onSelect(row.id)}
    />
  );
}

/** An average rank with its band's dot: the same colours as the map's pins. */
function RankValue({ value }: { value: number | null | undefined }) {
  if (value == null) return <span className="o-nil">–</span>;
  return (
    <span className="o-ls-rank">
      <i className="o-ls-swatch" data-band={rankBand(value)} aria-hidden />
      {value.toFixed(1)}
    </span>
  );
}

function Share({ percent }: { percent: number }) {
  return (
    <span className="o-kd">
      <span className="o-mini" aria-hidden>
        <i
          style={{
            width: `${Math.max(4, percent)}%`,
            background: "var(--ls-top)",
          }}
        />
      </span>
      <span className="o-n o-tnum o-ls-pct">{percent}%</span>
    </span>
  );
}

const STATUS_LABEL_KEYS: Partial<Record<LocalScanStatus, string>> = {
  [LocalScanStatus.Queued]: "local_seo.status_waiting",
  [LocalScanStatus.Running]: "local_seo.keywords_table.checking",
  [LocalScanStatus.Partial]: "local_seo.status_partial",
  [LocalScanStatus.Failed]: "local_seo.keywords_table.failed",
};

/** Only what the overview's date doesn't already say: not checked yet, a
 *  check still running or failed, or results from an older check. */
function ScanNote({
  scan,
  newestCheckId,
}: {
  scan: Scan | undefined;
  newestCheckId: string | undefined;
}) {
  const { locale, t } = useLocale();
  if (!scan)
    return newestCheckId ? (
      <span className="o-ls-status">
        {t("local_seo.keywords_table.not_checked")}
      </span>
    ) : null;
  const statusKey = STATUS_LABEL_KEYS[scan.status];
  if (statusKey)
    return (
      <span
        className="o-ls-status"
        data-tone={scan.status === LocalScanStatus.Failed ? "bad" : undefined}
        title={checkTime(scan.createdAt, locale)}
      >
        {t(statusKey)}
      </span>
    );
  if (newestCheckId && scan.checkId !== newestCheckId)
    return (
      <span
        className="o-ls-status"
        title={t("local_seo.latest_results_for_keyword", {
          date: checkTime(scan.createdAt, locale),
        })}
      >
        {checkDay(scan.createdAt, locale)}
      </span>
    );
  return null;
}
