import { getTranslation } from "@/client/lib/i18n";
import type { CsvValue } from "@/client/lib/csv";
import type {
  BacklinksSearchState,
  BacklinksTabRows,
} from "./backlinksPageTypes";

/** Builds the export table for the active tab, matching the on-screen table. */
export function buildBacklinksTabExport(args: {
  tab: BacklinksSearchState["tab"];
  rows: BacklinksTabRows;
}): { headers: string[]; rows: CsvValue[][] } {
  const { tab, rows } = args;

  if (tab === "backlinks") {
    return {
      headers: [
        getTranslation("backlinks.optic.export_domain"),
        getTranslation("backlinks.optic.export_source_url"),
        getTranslation("backlinks.optic.export_target_url"),
        getTranslation("backlinks.optic.export_anchor"),
        getTranslation("backlinks.optic.export_type"),
        getTranslation("backlinks.optic.export_dofollow"),
        getTranslation("backlinks.optic.export_rel_attributes"),
        getTranslation("backlinks.optic.export_domain_rank"),
        getTranslation("backlinks.optic.export_source_page_rank"),
        getTranslation("backlinks.optic.export_target_rank"),
        getTranslation("backlinks.optic.export_spam_score"),
        getTranslation("backlinks.backlinks_table.first_seen"),
        getTranslation("backlinks.optic.export_last_seen"),
        getTranslation("backlinks.optic.export_lost"),
        getTranslation("backlinks.optic.export_broken"),
        getTranslation("backlinks.optic.export_links_count"),
      ],
      rows: rows.backlinks.map((row) => [
        row.domainFrom,
        row.urlFrom,
        row.urlTo,
        row.anchor,
        row.itemType,
        row.isDofollow,
        row.relAttributes.join(", "),
        row.domainFromRank,
        row.pageFromRank,
        row.rank,
        row.spamScore,
        row.firstSeen,
        row.lastSeen,
        row.isLost,
        row.isBroken,
        row.linksCount,
      ]),
    };
  }

  if (tab === "domains") {
    return {
      headers: [
        getTranslation("backlinks.domains_table.domain"),
        getTranslation("backlinks.domains_table.backlinks"),
        getTranslation("backlinks.domains_table.referring_pages"),
        getTranslation("backlinks.domains_table.rank"),
        getTranslation("backlinks.optic.export_spam_score"),
        getTranslation("backlinks.backlinks_table.first_seen"),
        getTranslation("backlinks.overview.stats.broken_backlinks"),
        getTranslation("backlinks.overview.stats.broken_pages"),
      ],
      rows: rows.referringDomains.map((row) => [
        row.domain,
        row.backlinks,
        row.referringPages,
        row.rank,
        row.spamScore,
        row.firstSeen,
        row.brokenBacklinks,
        row.brokenPages,
      ]),
    };
  }

  return {
    headers: [
      getTranslation("backlinks.pages_table.page"),
      getTranslation("backlinks.pages_table.backlinks"),
      getTranslation("backlinks.pages_table.referring_domains"),
      getTranslation("backlinks.pages_table.rank"),
      getTranslation("backlinks.pages_table.broken_backlinks"),
    ],
    rows: rows.topPages.map((row) => [
      row.page,
      row.backlinks,
      row.referringDomains,
      row.rank,
      row.brokenBacklinks,
    ]),
  };
}

export function buildBacklinksTabFilename(
  tab: BacklinksSearchState["tab"],
  target: string,
) {
  const tabPrefix =
    tab === "backlinks"
      ? "backlinks"
      : tab === "domains"
        ? "referring-domains"
        : "top-pages";
  const normalizedTarget = target
    .toLowerCase()
    .trim()
    .replace(/https?:\/\//g, "")
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return `backlinks-${tabPrefix}${normalizedTarget ? `-${normalizedTarget}` : ""}`;
}
