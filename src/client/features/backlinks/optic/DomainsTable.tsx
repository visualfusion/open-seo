import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  type GridColumn,
  type GridSort,
  Favicon,
} from "@/client/components/optic";
import type { ReferringDomainRow } from "../backlinksPageTypes";
import { Authority, Count, SeenDate, SpamScore } from "./cells";
import { getAuthorityHelp, getSpamHelp, OpenLink } from "./shared";
import { useLocale } from "@/client/lib/i18n";

function siteUrl(domain: string) {
  return /^https?:\/\//.test(domain) ? domain : `https://${domain}`;
}

/** Referring domains: every site that links here, one row each. */
export function DomainsTable({
  rows,
  sort,
  onSort,
  onLookUp,
}: {
  rows: ReferringDomainRow[];
  sort: GridSort;
  onSort: (field: string) => void;
  onLookUp: (domain: string) => void;
}) {
  const { t } = useLocale();
  const authorityHelp = getAuthorityHelp(t);
  const spamHelp = getSpamHelp(t);
  const columns: GridColumn<ReferringDomainRow>[] = [
    {
      id: "domain",
      header: t("backlinks.domains_table.domain"),
      width: "minmax(140px, 2fr)",
      sortable: true,
      cell: (row) =>
        row.domain ? (
          <span className="bl-src">
            <Favicon domain={row.domain} />
            <span className="bl-src-text" title={row.domain}>
              <b>{row.domain}</b>
            </span>
          </span>
        ) : (
          <span className="o-nil">–</span>
        ),
    },
    {
      id: "backlinks",
      header: t("backlinks.domains_table.backlinks"),
      width: "108px",
      align: "end",
      sortable: true,
      cell: (row) => <Count value={row.backlinks} />,
    },
    {
      id: "referringPages",
      header: t("backlinks.optic.linking_pages"),
      width: "124px",
      align: "end",
      sortable: true,
      hideBelow: 820,
      cell: (row) => <Count value={row.referringPages} />,
    },
    {
      id: "rank",
      header: t("backlinks.optic.domain_authority"),
      help: t("backlinks.optic.domain_site_authority_help", {
        base: authorityHelp,
      }),
      width: "136px",
      align: "end",
      sortable: true,
      hideBelow: 480,
      cell: (row) => (
        <Authority
          value={row.rank}
          label={t("backlinks.optic.domain_authority")}
        />
      ),
    },
    {
      id: "spamScore",
      header: t("backlinks.backlinks_table.spam"),
      help: t("backlinks.optic.domain_spam_help", { base: spamHelp }),
      width: "72px",
      align: "end",
      sortable: true,
      hideBelow: 520,
      cell: (row) => <SpamScore value={row.spamScore} />,
    },
    {
      id: "firstSeen",
      header: t("backlinks.optic.first_seen_col"),
      help: t("backlinks.optic.first_seen_domain_help"),
      width: "104px",
      align: "end",
      sortable: true,
      hideBelow: 640,
      cell: (row) => <SeenDate value={row.firstSeen} />,
    },
    {
      id: "brokenBacklinks",
      header: t("backlinks.optic.broken_links"),
      help: t("backlinks.optic.broken_links_domain_help"),
      width: "116px",
      align: "end",
      sortable: true,
      hideBelow: 960,
      cell: (row) => (
        <Count
          value={row.brokenBacklinks}
          title={
            row.brokenPages
              ? t("backlinks.optic.broken_links_pages_title", {
                  links: fmtInt(row.brokenBacklinks),
                  pages: fmtInt(row.brokenPages),
                  pageNoun:
                    row.brokenPages === 1
                      ? t("backlinks.optic.noun_page_one")
                      : t("backlinks.optic.noun_page_many"),
                })
              : undefined
          }
        />
      ),
    },
  ];

  return (
    <DataGrid
      actionsWidth="72px"
      label={t("backlinks.optic.view_referring_domains")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.domain ?? ""}
      sort={sort}
      onSort={onSort}
      rowActions={(row) =>
        row.domain ? (
          <>
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn"
              aria-label={t("backlinks.optic.lookup_site_aria", {
                domain: row.domain,
              })}
              title={t("backlinks.optic.lookup_site_title")}
              tabIndex={-1}
              onClick={() => onLookUp(row.domain ?? "")}
            >
              <MagnifyingGlassIcon aria-hidden />
            </button>
            <OpenLink
              url={siteUrl(row.domain)}
              label={t("backlinks.optic.open_domain_aria", {
                domain: row.domain,
              })}
            />
          </>
        ) : null
      }
    />
  );
}
