import type { ReactNode } from "react";
import {
  DataGrid,
  Difficulty,
  fmtInt,
  type GridColumn,
} from "@/client/components/optic";
import { cpcHelp, formatUsd, type Money } from "@/client/lib/money";
import type {
  DomainSortMode,
  KeywordRow,
  SortOrder,
} from "@/client/features/domain/types";
import { toSortMode } from "@/client/features/domain/utils";
import { useLocale } from "@/client/lib/i18n";
import { ResultUrl } from "./ResultUrl";

type Props = {
  /** Hostname, for resolving relative result URLs. */
  domain: string;
  loading?: boolean;
  rows: KeywordRow[];
  /** The currency CPC shows in. */
  money: Money;
  sortMode: DomainSortMode;
  sortOrder: SortOrder;
  onSort: (sort: DomainSortMode) => void;
  selection?: {
    selected: Set<string>;
    onChange: (next: Set<string>) => void;
  };
  rowActions?: (row: KeywordRow) => ReactNode;
};

/**
 * The keywords a site ranks for: where it ranks, the visits that brings, and
 * the page that ranks. Traffic leads, because it's what the page is about.
 */
export function DomainKeywordsTable({
  domain,
  loading,
  rows,
  money,
  sortMode,
  sortOrder,
  onSort,
  selection,
  rowActions,
}: Props) {
  const { t } = useLocale();
  const columns: GridColumn<KeywordRow>[] = [
    {
      id: "keyword",
      header: t("domain.keywords_table.keyword"),
      width: "minmax(180px, 1.5fr)",
      cell: (row) => (
        <span className="o-kw" title={row.keyword}>
          <span>{row.keyword}</span>
        </span>
      ),
    },
    {
      id: "rank",
      header: t("domain.keywords_table.rank"),
      width: "72px",
      align: "end",
      sortable: true,
      cell: (row) => nil(row.position, String(row.position)),
    },
    {
      id: "traffic",
      header: t("domain.keywords_table.traffic"),
      width: "92px",
      align: "end",
      sortable: true,
      help: t("domain.optic.traffic_help"),
      cell: (row) => nil(row.traffic, fmtInt(Math.round(row.traffic ?? 0))),
    },
    {
      id: "volume",
      header: t("domain.keywords_table.volume"),
      width: "96px",
      align: "end",
      sortable: true,
      help: t("keywords.optic.avg_monthly_searches"),
      hideBelow: 640,
      cell: (row) => nil(row.searchVolume, fmtInt(row.searchVolume)),
    },
    {
      id: "score",
      header: t("keywords.results.filters.difficulty"),
      width: "112px",
      align: "end",
      sortable: true,
      help: t("keywords.optic.kd_help"),
      hideBelow: 760,
      cell: (row) => <Difficulty value={row.keywordDifficulty} />,
    },
    {
      id: "cpc",
      header: t("domain.keywords_table.cpc"),
      width: "84px",
      align: "end",
      sortable: true,
      help: cpcHelp(money),
      hideBelow: 900,
      cell: (row) => nil(row.cpc, formatUsd(row.cpc, money)),
    },
    {
      id: "url",
      header: t("domain.optic.ranking_page"),
      width: "minmax(140px, 1fr)",
      hideBelow: 560,
      cell: (row) => (
        <ResultUrl
          value={row.url || row.relativeUrl}
          label={row.relativeUrl ?? row.url ?? ""}
          domain={domain}
        />
      ),
    },
  ];

  return (
    <DataGrid
      loading={loading ? 10 : false}
      virtualize
      label={t("domain.optic.top_keywords")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.keyword}
      sort={{ field: sortMode, dir: sortOrder }}
      onSort={(field) => {
        const mode = toSortMode(field);
        if (mode) onSort(mode);
      }}
      selection={selection}
      rowActions={rowActions}
    />
  );
}

function nil(value: number | null, text: string) {
  return value == null ? <span className="o-nil">–</span> : text;
}
