import { CopyIcon } from "@phosphor-icons/react";
import {
  copyLines,
  DataGrid,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import type { TopPageRow } from "../backlinksPageTypes";
import { Authority, Count, PageText } from "./cells";
import { getAuthorityHelp, OpenLink } from "./shared";
import { useLocale } from "@/client/lib/i18n";

/** Top pages: the pages on the looked-up site that earn the most links. */
export function PagesTable({
  loading,
  rows,
  targetHost,
  sort,
  onSort,
}: {
  rows: TopPageRow[];
  targetHost: string;
  loading?: boolean;
  sort: GridSort;
  onSort: (field: string) => void;
}) {
  const { t } = useLocale();
  const authorityHelp = getAuthorityHelp(t);
  const columns: GridColumn<TopPageRow>[] = [
    {
      id: "page",
      header: t("backlinks.pages_table.page"),
      width: "minmax(160px, 3fr)",
      cell: (row) =>
        row.page ? (
          <span className="bl-page" title={row.page}>
            <PageText url={row.page} targetHost={targetHost} />
          </span>
        ) : (
          <span className="o-nil">–</span>
        ),
    },
    {
      id: "backlinks",
      header: t("backlinks.pages_table.backlinks"),
      width: "108px",
      align: "end",
      sortable: true,
      cell: (row) => <Count value={row.backlinks} />,
    },
    {
      id: "referringDomains",
      header: t("backlinks.optic.growth_referring_domains"),
      width: "148px",
      align: "end",
      sortable: true,
      cell: (row) => <Count value={row.referringDomains} />,
    },
    {
      id: "rank",
      header: t("backlinks.optic.page_authority"),
      help: t("backlinks.optic.page_authority_help", { base: authorityHelp }),
      width: "136px",
      align: "end",
      sortable: true,
      cell: (row) => (
        <Authority
          value={row.rank}
          label={t("backlinks.optic.page_authority")}
        />
      ),
    },
    {
      id: "brokenBacklinks",
      header: t("backlinks.optic.broken_links"),
      help: t("backlinks.optic.broken_links_page_help"),
      width: "116px",
      align: "end",
      sortable: true,
      cell: (row) => <Count value={row.brokenBacklinks} />,
    },
  ];

  return (
    <DataGrid
      loading={loading ? 10 : false}
      virtualize
      scrollX
      actionsWidth="72px"
      label={t("backlinks.optic.view_top_pages")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.page ?? ""}
      sort={sort}
      onSort={onSort}
      rowActions={(row) =>
        row.page ? (
          <>
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn"
              aria-label={t("backlinks.optic.copy_url")}
              title={t("backlinks.optic.copy_url")}
              tabIndex={-1}
              onClick={() =>
                void copyLines([row.page ?? ""], {
                  one: t("backlinks.optic.noun_url_one"),
                  many: t("backlinks.optic.noun_url_many"),
                })
              }
            >
              <CopyIcon aria-hidden />
            </button>
            <OpenLink
              url={row.page}
              label={t("backlinks.optic.open_this_page")}
            />
          </>
        ) : null
      }
    />
  );
}
