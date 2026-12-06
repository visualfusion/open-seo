import { sort } from "remeda";
import { useMemo } from "react";
import { ProhibitIcon } from "@phosphor-icons/react";
import { DataGrid, type GridColumn } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import type { RankPositionMatrixCell } from "@/serverFunctions/rank-tracking";
import type { RankTrackingRow } from "@/types/schemas/rank-tracking";
import { MoveBadge } from "./cells";
import { bucketOf, movement, shortDate } from "./positions";

type Run = { runId: string; checkedAt: string };

const KEYWORD_MIN = 200;
const RUN_COL = 60;
const CHANGE_COL = 84;

/** Distinct completed runs in a matrix payload (= history columns). */
export function countMatrixRuns(cells: RankPositionMatrixCell[]) {
  return new Set(cells.map((cell) => cell.runId)).size;
}

function buildMatrix(cells: RankPositionMatrixCell[]) {
  const runMap = new Map<string, string>();
  const byKeyword = new Map<string, Map<string, RankPositionMatrixCell>>();
  for (const cell of cells) {
    runMap.set(cell.runId, cell.checkedAt);
    let byRun = byKeyword.get(cell.trackingKeywordId);
    if (!byRun) {
      byRun = new Map();
      byKeyword.set(cell.trackingKeywordId, byRun);
    }
    byRun.set(cell.runId, cell);
  }
  const runs: Run[] = sort(
    [...runMap.entries()].map(([runId, checkedAt]) => ({ runId, checkedAt })),
    (a, b) => a.checkedAt.localeCompare(b.checkedAt),
  );
  return { runs, byKeyword };
}

/**
 * Keywords down, checks across, oldest on the left. Each cell is the position
 * on that date, tinted by its band, so a row that darkens is a keyword
 * climbing. The last column sums the climb across the checks shown. When the
 * panel narrows, the oldest checks drop first, so the newest stay in view
 * without a sideways scroll.
 */
export function HistoryMatrix({
  cells,
  rows,
  depth,
  currentId,
  onOpen,
}: {
  cells: RankPositionMatrixCell[];
  rows: RankTrackingRow[];
  depth: number;
  currentId: string | null;
  onOpen: (row: RankTrackingRow) => void;
}) {
  const { locale, t } = useLocale();
  const { runs, byKeyword } = useMemo(() => buildMatrix(cells), [cells]);
  const first = runs[0];

  const columns: GridColumn<RankTrackingRow>[] = [
    {
      id: "keyword",
      header: t("ranks.keyword"),
      width: `minmax(${KEYWORD_MIN - 40}px, 1fr)`,
      cell: (row) => (
        <span className="rt-kw">
          <span className="rt-kw-text" title={row.keyword}>
            {row.keyword}
          </span>
        </span>
      ),
    },
    ...runs.map((run, index): GridColumn<RankTrackingRow> => {
      // Newest checks stay; each older one needs another column's width.
      const fromNewest = runs.length - 1 - index;
      return {
        id: run.runId,
        header: shortDate(run.checkedAt, locale),
        width: `${RUN_COL}px`,
        align: "end",
        hideBelow:
          fromNewest === 0
            ? undefined
            : 36 + KEYWORD_MIN + CHANGE_COL + RUN_COL * (fromNewest + 1),
        cell: (row) => (
          <MatrixCell
            cell={byKeyword.get(row.trackingKeywordId)?.get(run.runId)}
            depth={depth}
          />
        ),
      };
    }),
    {
      id: "change",
      header: t("ranks.details.change_col"),
      width: `${CHANGE_COL}px`,
      align: "end",
      help: first
        ? t("ranks.details.places_gained_lost", {
            since: shortDate(first.checkedAt, locale),
          })
        : undefined,
      cell: (row) => {
        const byRun = byKeyword.get(row.trackingKeywordId);
        const checked = runs
          .map((run) => byRun?.get(run.runId))
          .filter((cell) => cell?.checked);
        const from = checked[0];
        const to = checked.at(-1);
        if (!from || !to || from === to) return null;
        return (
          <MoveBadge
            move={movement({
              position: to.position,
              previousPosition: from.position,
              rankingUrl: null,
              serpFeatures: [],
              checkedAt: to.checkedAt,
            })}
            title={t("ranks.details.matrix_change_title", {
              from:
                from.position ?? t("ranks.details.not_in_top_depth", { depth }),
              fromDate: shortDate(from.checkedAt, locale),
              to:
                to.position ??
                t("ranks.details.not_in_top_depth_lower", { depth }),
              toDate: shortDate(to.checkedAt, locale),
            })}
          />
        );
      },
    },
  ];

  return (
    <>
      <p className="rt-matrix-key">
        <span>
          <b className="rt-mx" data-bucket="top3">
            2
          </b>{" "}
          {t("ranks.overview.top_3")}
        </span>
        <span>
          <b className="rt-mx" data-bucket="top10">
            7
          </b>{" "}
          {t("ranks.overview.top_4_10")}
        </span>
        <span>
          <b className="rt-mx" data-bucket="top20">
            14
          </b>{" "}
          {t("ranks.overview.top_11_20")}
        </span>
        {depth > 20 ? (
          <span>
            <b className="rt-mx" data-bucket="beyond">
              34
            </b>{" "}
            {t("ranks.details.below_20")}
          </span>
        ) : null}
        <span>
          <b className="rt-mx rt-mx-nil">–</b>{" "}
          {t("ranks.details.not_in_top_depth", { depth })}
        </span>
        <span>
          <ProhibitIcon aria-hidden />{" "}
          {t("ranks.details.no_result_from_google")}
        </span>
      </p>
      <DataGrid
        label={t("ranks.details.positions_by_check")}
        columns={columns}
        rows={rows}
        getRowId={(row) => row.trackingKeywordId}
        currentRowId={currentId}
        onRowOpen={onOpen}
      />
    </>
  );
}

function MatrixCell({
  cell,
  depth,
}: {
  cell: RankPositionMatrixCell | undefined;
  depth: number;
}) {
  const { t } = useLocale();
  // No cell at all means the keyword wasn't tracked yet.
  if (!cell) return null;
  if (!cell.checked) {
    return (
      <span
        className="rt-mx-icon"
        title={t("ranks.details.no_result_from_google_check")}
      >
        <ProhibitIcon aria-label={t("ranks.overview.not_checked")} />
      </span>
    );
  }
  if (cell.position === null) {
    return (
      <span
        className="rt-mx rt-mx-nil"
        title={t("ranks.details.not_in_the_top_depth", { depth })}
      >
        –
      </span>
    );
  }
  return (
    <span className="rt-mx" data-bucket={bucketOf(cell.position)}>
      {cell.position}
    </span>
  );
}
