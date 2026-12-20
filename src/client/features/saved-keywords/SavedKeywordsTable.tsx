import { Link } from "@tanstack/react-router";
import { CopyIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  copyLines,
  DataGrid,
  Difficulty,
  fmtDecimal,
  fmtInt,
  IntentLabel,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import { cpcHelp, formatUsd } from "@/client/lib/money";
import { useMoney } from "@/client/lib/useMoney";
import type { SavedKeywordRow } from "@/types/keywords";
import { TagChip } from "./TagChip";
import { formatFetchedDate, toKeywordIntent } from "./savedKeywordsUtils";

/** Tags a row shows before folding the rest into "+N". */
const ROW_TAG_LIMIT = 2;

const nil = <span className="o-nil">–</span>;

export function SavedKeywordsTable({
  projectId,
  rows,
  sort,
  onSort,
  selected,
  onSelect,
  selectedTagIds,
  onToggleTag,
  showTags,
  compact,
  loading = false,
}: {
  projectId: string;
  rows: SavedKeywordRow[];
  sort: GridSort | undefined;
  onSort: (field: string) => void;
  selected: Set<string>;
  onSelect: (next: Set<string>) => void;
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
  /** The project has tags, so the Tags column earns its place. */
  showTags: boolean;
  /** Narrow screens: no hover actions. */
  compact: boolean;
  /** Ghost rows in the table's own columns while the first page loads. */
  loading?: boolean | number;
}) {
  const { locale, t } = useLocale();
  const money = useMoney();
  const columns: GridColumn<SavedKeywordRow>[] = [
    {
      id: "keyword",
      header: t("keywords.results.table.columns.keyword"),
      width: "minmax(120px, 340px)",
      sortable: true,
      cell: (row) => (
        <span className="o-kw" title={row.keyword}>
          <span>{row.keyword}</span>
        </span>
      ),
    },
    {
      id: "searchVolume",
      header: t("keywords.results.table.columns.volume"),
      width: compact ? "72px" : "88px",
      align: "end",
      sortable: true,
      help: t("keywords.optic.avg_monthly_searches"),
      cell: (row) =>
        row.searchVolume == null ? nil : fmtInt(row.searchVolume),
    },
    {
      id: "keywordDifficulty",
      header: compact
        ? t("saved_keywords.optic.kd_short")
        : t("keywords.results.filters.difficulty"),
      width: compact ? "64px" : "108px",
      align: "end",
      sortable: true,
      help: t("keywords.optic.kd_help"),
      cell: (row) => <Difficulty value={row.keywordDifficulty} />,
    },
    {
      id: "cpc",
      header: t("keywords.results.table.columns.cpc"),
      width: "76px",
      align: "end",
      sortable: true,
      help: cpcHelp(money),
      hideBelow: 820,
      cell: (row) => (row.cpc == null ? nil : formatUsd(row.cpc, money)),
    },
    {
      id: "competition",
      header: t("keywords.overview.competition"),
      width: "108px",
      align: "end",
      sortable: true,
      help: t("keywords.optic.competition_help"),
      hideBelow: 1240,
      cell: (row) =>
        row.competition == null ? nil : fmtDecimal(row.competition),
    },
    {
      id: "intent",
      header: t("keywords.results.table.columns.intent"),
      width: "124px",
      hideBelow: 960,
      cell: (row) => {
        const intent = toKeywordIntent(row.intent);
        return intent === "unknown" ? nil : <IntentLabel intent={intent} />;
      },
    },
    {
      id: "fetchedAt",
      header: t("saved_keywords.optic.updated_col"),
      width: "84px",
      align: "end",
      sortable: true,
      help: t("saved_keywords.optic.updated_help"),
      hideBelow: 1080,
      cell: (row) =>
        row.fetchedAt == null ? (
          <span
            className="o-nil"
            title={t("saved_keywords.optic.not_fetched_yet")}
          >
            –
          </span>
        ) : (
          <span
            className="o-sk-date"
            title={new Date(row.fetchedAt).toLocaleString()}
          >
            {formatFetchedDate(row.fetchedAt, new Date(), locale)}
          </span>
        ),
    },
    {
      id: "tags",
      header: t("saved_keywords.optic.tags_col"),
      width: "minmax(150px, 1fr)",
      hideBelow: 600,
      cell: (row) => (
        <RowTags
          tags={row.tags}
          selectedTagIds={selectedTagIds}
          onToggleTag={onToggleTag}
        />
      ),
    },
  ];

  return (
    <DataGrid
      virtualize
      label={t("saved_keywords.title")}
      columns={showTags ? columns : columns.filter((c) => c.id !== "tags")}
      rows={rows}
      getRowId={(row) => row.id}
      loading={loading}
      sort={sort}
      onSort={onSort}
      selection={{ selected, onChange: onSelect }}
      actionsWidth="72px"
      rowActions={
        compact
          ? undefined
          : (row) => (
              <>
                <Link
                  to="/p/$projectId/keywords"
                  params={{ projectId }}
                  search={{ q: row.keyword, loc: row.locationCode }}
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={t("keywords.optic.research_aria", {
                    keyword: row.keyword,
                  })}
                  title={t("keywords.optic.research_keyword")}
                  tabIndex={-1}
                >
                  <MagnifyingGlassIcon aria-hidden />
                </Link>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={t("keywords.optic.copy_aria", {
                    keyword: row.keyword,
                  })}
                  title={t("keywords.optic.copy_keyword")}
                  tabIndex={-1}
                  onClick={() => void copyLines([row.keyword])}
                >
                  <CopyIcon aria-hidden />
                </button>
              </>
            )
      }
    />
  );
}

function RowTags({
  tags,
  selectedTagIds,
  onToggleTag,
}: {
  tags: SavedKeywordRow["tags"];
  selectedTagIds: string[];
  onToggleTag: (tagId: string) => void;
}) {
  if (tags.length === 0) return null;
  const shown = tags.slice(0, ROW_TAG_LIMIT);
  const title = (from: number) =>
    tags
      .slice(from)
      .map((tag) => tag.name)
      .join(", ");
  // Two counts: a narrow cell shows one tag, so its "+N" counts one more.
  // The stylesheet picks one with a container query on the cell.
  return (
    <span className="o-sk-tags">
      {shown.map((tag) => (
        <TagChip
          key={tag.id}
          tag={tag}
          pressed={selectedTagIds.includes(tag.id)}
          onClick={() => onToggleTag(tag.id)}
        />
      ))}
      {tags.length > ROW_TAG_LIMIT ? (
        <span className="o-sk-more o-sk-more-wide" title={title(ROW_TAG_LIMIT)}>
          +{tags.length - ROW_TAG_LIMIT}
        </span>
      ) : null}
      {tags.length > 1 ? (
        <span className="o-sk-more o-sk-more-narrow" title={title(1)}>
          +{tags.length - 1}
        </span>
      ) : null}
    </span>
  );
}
