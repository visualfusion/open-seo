import type { GridColumn } from "@/client/components/optic";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
} from "@/client/lib/i18n";
import type { getSearchPerformanceDetail } from "@/serverFunctions/searchPerformance";
import {
  formatCount,
  formatPosition,
  pagePath,
} from "./SearchPerformanceColumns";

type RelatedRow = Extract<
  Awaited<ReturnType<typeof getSearchPerformanceDetail>>,
  { connected: true }
>["related"][number];

export function relatedColumns(
  dimension: "query" | "page",
  locale: Locale = getCurrentLocale(),
): GridColumn<RelatedRow>[] {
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
      cell: (row) => (
        <span className="sp-key" title={row.key}>
          {dimension === "page" ? pagePath(row.key) : row.key}
        </span>
      ),
    },
    {
      id: "clicks",
      header: getTranslation("search_performance.columns.clicks", locale),
      width: "72px",
      align: "end",
      cell: (row) => formatCount(row.clicks, locale),
    },
    {
      id: "impressions",
      header: getTranslation("search_performance.columns.impressions", locale),
      width: "104px",
      align: "end",
      hideBelow: 440,
      cell: (row) => formatCount(row.impressions, locale),
    },
    {
      id: "position",
      header: getTranslation("search_performance.columns.position", locale),
      width: "84px",
      align: "end",
      help: getTranslation(
        "search_performance.optic.drawer_position_help",
        locale,
      ),
      cell: (row) => formatPosition(row.position),
    },
  ];
}
