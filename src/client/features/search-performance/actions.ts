import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { normalizeExportValue, type CsvValue } from "@/client/lib/csv";
import { exportRows } from "@/client/lib/exportRows";
import { getCurrentLocale, getTranslation } from "@/client/lib/i18n";
import { captureClientEvent } from "@/client/lib/posthog";
import { saveKeywords } from "@/serverFunctions/keywords";
import type { SearchPerformanceTableDimension } from "@/types/schemas/search-performance";
import type {
  Report,
  SearchPerformanceTableRow,
} from "./SearchPerformanceColumns";
import { copyText } from "@/client/lib/clipboard";

export type ExportFormat = "csv" | "excel" | "sheets";

type ExportTable = { filename: string; headers: string[]; rows: CsvValue[][] };

function stamp(range: Report["range"]) {
  return `${range.startDate}-to-${range.endDate}`;
}

function runExport(table: ExportTable, format: ExportFormat): Promise<void> {
  return exportRows({ format, feature: "search_performance", ...table });
}

export function exportOpportunities(
  report: Report,
  format: ExportFormat,
): Promise<void> {
  const locale = getCurrentLocale();
  return runExport(
    {
      filename: `search-performance-striking-distance-${stamp(report.range)}`,
      headers: [
        getTranslation("search_performance.columns.query", locale),
        getTranslation("search_performance.columns.page", locale),
        getTranslation("search_performance.columns.impressions", locale),
        getTranslation("search_performance.columns.clicks", locale),
        getTranslation("search_performance.columns.position", locale),
      ],
      rows: report.strikingDistance.map((row) => [
        row.query,
        row.page,
        row.impressions,
        row.clicks,
        row.position,
      ]),
    },
    format,
  );
}

/** The full queries or pages dataset (fetched separately, not the visible
 *  page), so pagination never truncates a download. */
export function exportDimension({
  dimension,
  rows,
  range,
  format,
  showPosition,
  isGenerativeAi = false,
}: {
  dimension: SearchPerformanceTableDimension;
  rows: Omit<SearchPerformanceTableRow, "prevClicks">[];
  range: Report["range"];
  format: ExportFormat;
  showPosition: boolean;
  isGenerativeAi?: boolean;
}): Promise<void> {
  const locale = getCurrentLocale();
  const isPage = dimension === "page";
  const prefix = isGenerativeAi
    ? "search-performance-ai"
    : "search-performance";
  return runExport(
    {
      filename: `${prefix}-${isPage ? "pages" : "queries"}-${stamp(range)}`,
      headers: [
        getTranslation(
          isPage
            ? "search_performance.columns.page"
            : "search_performance.columns.query",
          locale,
        ),
        getTranslation("search_performance.columns.clicks", locale),
        getTranslation("search_performance.columns.impressions", locale),
        getTranslation("search_performance.optic.export_ctr_pct", locale),
        ...(showPosition
          ? [getTranslation("search_performance.columns.position", locale)]
          : []),
      ],
      rows: rows.map((row) => [
        row.key,
        row.clicks,
        row.impressions,
        // CTR is a 0-1 ratio; exports keep two decimals, which would turn
        // 0.0234 into 0.02. As a percentage the same precision reads 2.34.
        Math.round(row.ctr * 10_000) / 100,
        ...(showPosition ? [row.position] : []),
      ]),
    },
    format,
  );
}

/** Copies queries one per line. GSC query strings are untrusted and may
 *  begin with =, +, - or @, so each is sanitized for spreadsheets. */
export async function copyQueries(queries: string[]) {
  const locale = getCurrentLocale();
  try {
    await copyText(
      queries.map((query) => normalizeExportValue(query)).join("\n"),
    );
    toast.success(
      getTranslation(
        queries.length === 1
          ? "search_performance.striking.copied_singular"
          : "search_performance.striking.copied_plural",
        locale,
        { count: queries.length },
      ),
    );
  } catch {
    toast.error(
      getTranslation("search_performance.striking.copy_failed", locale),
    );
  }
}

/** Saves Search Console queries to the project's saved keywords. */
export function useSaveQueriesAsKeywords(
  projectId: string,
  onSaved?: () => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keywords: string[]) =>
      saveKeywords({ data: { projectId, keywords } }),
    onSuccess: (_result, keywords) => {
      const locale = getCurrentLocale();
      captureClientEvent("keyword:save", {
        source_feature: "search_performance",
        keyword_count: keywords.length,
      });
      void queryClient.invalidateQueries({
        queryKey: ["savedKeywords", projectId],
      });
      toast.success(
        getTranslation(
          keywords.length === 1
            ? "search_performance.striking.saved_singular"
            : "search_performance.striking.saved_plural",
          locale,
          { count: keywords.length },
        ),
      );
      onSaved?.();
    },
  });
}
