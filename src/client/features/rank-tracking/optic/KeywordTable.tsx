import { sort as sortArray } from "remeda";
import { ArrowSquareOutIcon, StarIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  Difficulty,
  fmtCompact,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import { cpcHelp, formatUsd } from "@/client/lib/money";
import { useMoney } from "@/client/lib/useMoney";
import { googleSerpUrl } from "@/shared/google-serp-url";
import { getCurrentLocale, useLocale } from "@/client/lib/i18n";
import type {
  RankTrackingConfig,
  RankTrackingRow,
} from "@/types/schemas/rank-tracking";
import type { RankTrackingDetailSearch } from "@/types/schemas/rank-tracking-search";
import { FEATURE_SHORT_LABELS } from "../RankTrackingTableParts";
import { ChangeValue, PositionValue, RankingUrl, SerpTags } from "./cells";
import type { Device } from "./positions";

export type SortField = NonNullable<RankTrackingDetailSearch["sort"]>;

/** The grid's column id for a URL sort field: both device positions are one column. */
export function sortColumn(field: SortField) {
  return field === "desktopPosition" || field === "mobilePosition"
    ? "position"
    : field;
}

function compareNullable(
  a: number | null,
  b: number | null,
  dir: "asc" | "desc",
) {
  // Missing values sort last either way: "no data" is never the best or worst.
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return dir === "asc" ? a - b : b - a;
}

/** Pinned keywords first, then the chosen sort. */
export function sortRows(
  rows: RankTrackingRow[],
  field: SortField,
  dir: "asc" | "desc",
): RankTrackingRow[] {
  const collator = new Intl.Collator(getCurrentLocale(), { numeric: true });
  const value = (row: RankTrackingRow): number | null => {
    switch (field) {
      case "desktopPosition":
        return row.desktop.position;
      case "mobilePosition":
        return row.mobile.position;
      case "volume":
        return row.searchVolume;
      case "kd":
        return row.keywordDifficulty;
      case "cpc":
        return row.cpc;
      default:
        return null;
    }
  };
  return sortArray(rows, (a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (field === "keyword") {
      const order = collator.compare(a.keyword, b.keyword);
      return dir === "asc" ? order : -order;
    }
    return compareNullable(value(a), value(b), dir);
  });
}

export function KeywordTable({
  rows,
  config,
  device,
  since,
  sort,
  onSort,
  selected,
  onSelect,
  currentId,
  onOpen,
  onSetPinned,
}: {
  rows: RankTrackingRow[];
  config: RankTrackingConfig;
  device: Device;
  since: string;
  sort: GridSort;
  onSort: (column: string) => void;
  selected: Set<string>;
  onSelect: (next: Set<string>) => void;
  currentId: string | null;
  onOpen: (row: RankTrackingRow) => void;
  onSetPinned: (vars: { trackingKeywordId: string; pinned: boolean }) => void;
}) {
  const { t } = useLocale();
  const money = useMoney();
  const depth = config.serpDepth;
  // An empty column adds nothing: show SERP features only when some row has one.
  const anyFeatures = rows.some((row) =>
    row[device].serpFeatures.some((feature) => feature in FEATURE_SHORT_LABELS),
  );
  const local = Boolean(config.locationName);

  const columns: GridColumn<RankTrackingRow>[] = [
    {
      id: "keyword",
      header: t("ranks.keyword"),
      width: "minmax(220px, 1.3fr)",
      sortable: true,
      cell: (row) => (
        <span className="rt-kw">
          <span className="rt-kw-text" title={row.keyword}>
            {row.keyword}
          </span>
          {row.matchCase ? (
            <span
              className="rt-case"
              title={t("ranks.details.match_case_tooltip")}
            >
              Aa
            </span>
          ) : null}
          <button
            type="button"
            className="rt-pin"
            aria-pressed={row.pinned}
            aria-label={
              row.pinned
                ? t("ranks.details.unpin_named", { keyword: row.keyword })
                : t("ranks.details.pin_named", { keyword: row.keyword })
            }
            title={
              row.pinned
                ? t("ranks.details.pinned_click_unpin")
                : t("ranks.details.pin_to_top")
            }
            onClick={(event) => {
              event.stopPropagation();
              onSetPinned({
                trackingKeywordId: row.trackingKeywordId,
                pinned: !row.pinned,
              });
            }}
          >
            <StarIcon aria-hidden />
          </button>
        </span>
      ),
    },
    {
      id: "position",
      header: t("ranks.position"),
      width: "128px",
      align: "end",
      sortable: true,
      help: t("ranks.details.position_help", { depth }),
      cell: (row) => <PositionValue result={row[device]} depth={depth} />,
    },
    {
      id: "change",
      header: t("ranks.details.change_col"),
      width: "84px",
      align: "end",
      help: t("ranks.details.places_gained_lost", { since }),
      cell: (row) => <ChangeValue result={row[device]} since={since} />,
    },
    {
      id: "url",
      header: t("ranks.details.ranking_page"),
      width: "minmax(160px, 1fr)",
      hideBelow: 760,
      cell: (row) => (
        <RankingUrl url={row[device].rankingUrl} domain={config.domain} />
      ),
    },
    {
      id: "volume",
      header: local
        ? t("ranks.details.local_volume_short")
        : t("ranks.details.volume_short"),
      width: local ? "112px" : "92px",
      align: "end",
      sortable: true,
      hideBelow: 560,
      help: local
        ? t("ranks.details.volume_local_help")
        : t("ranks.details.volume_help"),
      cell: (row) =>
        row.searchVolume == null ? (
          <span className="o-nil">–</span>
        ) : (
          fmtCompact(row.searchVolume)
        ),
    },
    {
      id: "kd",
      header: t("ranks.details.difficulty"),
      width: "104px",
      align: "end",
      sortable: true,
      hideBelow: 900,
      help: t("ranks.details.kd_help"),
      cell: (row) => <Difficulty value={row.keywordDifficulty} />,
    },
    {
      id: "cpc",
      header: t("ranks.cpc"),
      width: "76px",
      align: "end",
      sortable: true,
      hideBelow: 1000,
      help: cpcHelp(money),
      cell: (row) =>
        row.cpc == null ? (
          <span className="o-nil">–</span>
        ) : (
          formatUsd(row.cpc, money)
        ),
    },
    ...(anyFeatures
      ? [
          {
            id: "serp",
            header: t("ranks.details.serp_features_lower"),
            width: "minmax(112px, 0.7fr)",
            hideBelow: 1180,
            help: t("ranks.details.serp_help"),
            cell: (row: RankTrackingRow) => (
              <SerpTags features={row[device].serpFeatures} />
            ),
          },
        ]
      : []),
  ];

  return (
    <DataGrid
      virtualize
      label={t("ranks.details.tracked_keywords")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.trackingKeywordId}
      sort={sort}
      onSort={onSort}
      selection={{ selected, onChange: onSelect }}
      currentRowId={currentId}
      onRowOpen={onOpen}
      actionsWidth="48px"
      rowActions={(row) => (
        <a
          className="o-btn o-btn-quiet o-sm o-icon-btn"
          href={googleSerpUrl(row.keyword, {
            locationCode: config.locationCode,
            languageCode: config.languageCode,
            locationName: config.locationName ?? undefined,
          })}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-label={t("ranks.details.search_on_google_named", {
            keyword: row.keyword,
          })}
          title={t("ranks.details.search_on_google_tooltip")}
        >
          <ArrowSquareOutIcon aria-hidden />
        </a>
      )}
    />
  );
}
