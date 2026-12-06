import type { CsvValue } from "@/client/lib/csv";
import { getTranslation } from "@/client/lib/i18n";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import type { BrandLookupResult } from "@/types/schemas/ai-search";

type CitationTab = "queries" | "pages";

type PageRow = BrandLookupResult["topPages"][number];
type QueryRow = BrandLookupResult["topQueries"][number];

export function buildBrandLookupExport(
  tab: CitationTab,
  sortedPages: PageRow[],
  sortedQueries: QueryRow[],
): { headers: string[]; rows: CsvValue[][] } {
  if (tab === "pages") {
    return {
      headers: [
        getTranslation("brand_lookup.details.export_col_url"),
        getTranslation("brand_lookup.details.export_col_domain"),
        getTranslation("brand_lookup.details.export_col_platform"),
        getTranslation("brand_lookup.details.export_col_source_mentions"),
        getTranslation("brand_lookup.details.export_col_source_vol"),
        getTranslation("brand_lookup.details.export_col_prompt_examples"),
      ],
      rows: sortedPages.map((row) => [
        row.url,
        row.domain ?? "",
        formatPlatformLabel(row.platform),
        row.mentions ?? "",
        row.capturedVolume ?? "",
        row.keywords.map((keyword) => keyword.question).join("; "),
      ]),
    };
  }
  return {
    headers: [
      getTranslation("brand_lookup.details.export_col_query"),
      getTranslation("brand_lookup.details.export_col_platform"),
      getTranslation("brand_lookup.details.export_col_ai_vol"),
      getTranslation("brand_lookup.details.export_col_first_seen"),
      getTranslation("brand_lookup.details.export_col_last_seen"),
    ],
    rows: sortedQueries.map((row) => [
      row.question,
      formatPlatformLabel(row.platform),
      row.aiSearchVolume ?? "",
      row.firstSeenAt ?? "",
      row.lastSeenAt ?? "",
    ]),
  };
}

export function brandLookupExportFilename(
  tab: CitationTab,
  resolvedTarget: string,
) {
  const slug = slugify(resolvedTarget);
  return tab === "pages"
    ? `ai-brand-lookup-pages-${slug}`
    : `ai-brand-lookup-queries-${slug}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
