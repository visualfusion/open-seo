import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import type { GridColumn } from "@/client/components/optic";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
  useLocale,
} from "@/client/lib/i18n";
import { safeHttpUrl } from "@/shared/safe-url";
import type {
  getSearchPerformanceOpportunities,
  getSearchPerformanceReport,
  getSearchPerformanceTable,
} from "@/serverFunctions/searchPerformance";
import { formatCount, formatCtr, formatPosition } from "./format";
import { ClickChange } from "./metrics";

export type Report = Extract<
  Awaited<ReturnType<typeof getSearchPerformanceReport>>,
  { connected: true }
>;
export type SearchPerformanceTableRow = Extract<
  Awaited<ReturnType<typeof getSearchPerformanceTable>>,
  { connected: true }
>["rows"][number];
export type OpportunityRow = Extract<
  Awaited<ReturnType<typeof getSearchPerformanceOpportunities>>,
  { connected: true }
>["rows"][number];

// The dashboard formats its Search Console numbers the same way.
export { formatCount, formatCtr, formatPosition };

/** A page URL without its scheme, which only pushes the path out of view. */
export function displayKey(key: string): string {
  return key.replace(/^https?:\/\//, "");
}

/**
 * A page of this property as its path: every page shares the origin, so the
 * path is the part that tells pages apart. "/" for the home page.
 */
export function pagePath(url: string): string {
  try {
    const { pathname, search } = new URL(url);
    return `${pathname}${search}` || "/";
  } catch {
    return displayKey(url);
  }
}

/** The page as a link out, its path as the text. */
export function PageLink({ url }: { url: string }) {
  const href = safeHttpUrl(url);
  const path = pagePath(url);
  if (!href) return <span title={url}>{path}</span>;
  return (
    <a
      className="sp-page-link"
      href={href}
      target="_blank"
      rel="noreferrer"
      title={url}
      onClick={(event) => event.stopPropagation()}
    >
      <span>{path}</span>
      <ArrowSquareOutIcon aria-hidden />
    </a>
  );
}

/** A page as the row's name, with a way out to the page itself on hover. */
function PageKey({ url }: { url: string }) {
  const { t } = useLocale();
  const href = safeHttpUrl(url);
  return (
    <span className="sp-key-line">
      <span className="sp-key" title={url}>
        {pagePath(url)}
      </span>
      {href ? (
        <a
          className="sp-out"
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={t("search_performance.optic.open_url_aria", { url })}
          title={t("search_performance.optic.open_page_title")}
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
        >
          <ArrowSquareOutIcon aria-hidden />
        </a>
      ) : null}
    </span>
  );
}

/** The Queries or Pages table. Position only exists for web search. */
export function dimensionColumns(
  dimension: "query" | "page",
  showPosition: boolean,
  locale: Locale = getCurrentLocale(),
): GridColumn<SearchPerformanceTableRow>[] {
  return [
    {
      id: "key",
      header: getTranslation(
        dimension === "query"
          ? "search_performance.columns.query"
          : "search_performance.columns.page",
        locale,
      ),
      width: "minmax(140px, 1fr)",
      cell: (row) =>
        dimension === "query" ? (
          <span className="sp-key" title={row.key}>
            {row.key}
          </span>
        ) : (
          <PageKey url={row.key} />
        ),
    },
    {
      id: "clicks",
      header: getTranslation("search_performance.columns.clicks", locale),
      width: "96px",
      align: "end",
      sortable: true,
      cell: (row) => formatCount(row.clicks, locale),
    },
    {
      id: "change",
      header: getTranslation("search_performance.totals.change", locale),
      width: "96px",
      align: "end",
      sortable: true,
      help: getTranslation("search_performance.optic.col_change_help", locale),
      cell: (row) => (
        <ClickChange
          change={row.prevClicks === null ? null : row.clicks - row.prevClicks}
        />
      ),
    },
    {
      id: "impressions",
      header: getTranslation("search_performance.columns.impressions", locale),
      width: "116px",
      align: "end",
      sortable: true,
      hideBelow: 560,
      cell: (row) => formatCount(row.impressions, locale),
    },
    {
      id: "ctr",
      header: getTranslation("search_performance.columns.ctr", locale),
      width: "84px",
      align: "end",
      sortable: true,
      hideBelow: 680,
      help: getTranslation("search_performance.optic.col_ctr_help", locale),
      cell: (row) => formatCtr(row.ctr),
    },
    ...(showPosition
      ? [
          {
            id: "position",
            header: getTranslation(
              "search_performance.columns.position",
              locale,
            ),
            width: "96px",
            align: "end" as const,
            sortable: true,
            hideBelow: 460,
            help: getTranslation(
              "search_performance.optic.col_position_help",
              locale,
            ),
            cell: (row: SearchPerformanceTableRow) =>
              formatPosition(row.position),
          },
        ]
      : []),
  ];
}

export function opportunityColumns(
  locale: Locale = getCurrentLocale(),
): GridColumn<OpportunityRow>[] {
  return [
    {
      id: "query",
      header: getTranslation("search_performance.columns.query", locale),
      width: "minmax(140px, 1fr)",
      cell: (row) => (
        <span className="sp-key" title={row.query}>
          {row.query}
        </span>
      ),
    },
    {
      id: "page",
      header: getTranslation(
        "search_performance.optic.col_page_to_improve",
        locale,
      ),
      width: "minmax(160px, 0.9fr)",
      hideBelow: 720,
      help: getTranslation(
        "search_performance.optic.col_page_to_improve_help",
        locale,
      ),
      cell: (row) => <PageLink url={row.page} />,
    },
    {
      id: "impressions",
      header: getTranslation("search_performance.columns.impressions", locale),
      width: "104px",
      align: "end",
      sortable: true,
      cell: (row) => formatCount(row.impressions, locale),
    },
    {
      id: "clicks",
      header: getTranslation("search_performance.columns.clicks", locale),
      width: "88px",
      align: "end",
      sortable: true,
      hideBelow: 520,
      cell: (row) => formatCount(row.clicks, locale),
    },
    {
      id: "position",
      header: getTranslation("search_performance.columns.position", locale),
      width: "84px",
      align: "end",
      sortable: true,
      help: getTranslation(
        "search_performance.optic.col_position_help",
        locale,
      ),
      cell: (row) => formatPosition(row.position),
    },
  ];
}
