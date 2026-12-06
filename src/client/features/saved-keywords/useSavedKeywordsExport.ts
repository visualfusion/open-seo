import { useState } from "react";
import { toast } from "sonner";
import { formatCentsForCsv } from "@/client/features/keywords/state/keywordControllerActions";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { exportRows } from "@/client/lib/exportRows";
import { getTranslation } from "@/client/lib/i18n";
import { exportSavedKeywords } from "@/serverFunctions/keywords";
import type { SavedKeywordRow } from "@/types/keywords";
import type { ExportSavedKeywordsInput } from "@/types/schemas/keywords";
import {
  getSavedKeywordExportHeaders,
  savedKeywordExportRow,
} from "./savedKeywordsUtils";

export type SavedKeywordsExportFormat = "csv" | "excel" | "sheets";

async function runExport(
  format: SavedKeywordsExportFormat,
  rows: SavedKeywordRow[],
  scope?: "selection",
) {
  const tableRows = rows.map(savedKeywordExportRow);
  await exportRows({
    format,
    feature: "saved_keywords",
    headers: getSavedKeywordExportHeaders(),
    // CSV and the Excel copy of it show cents; Sheets keeps raw numbers.
    rows: format === "sheets" ? tableRows : formatCentsForCsv(tableRows),
    filename: "saved-keywords",
    scope,
  });
}

/**
 * Exports every keyword the filters show (fetched from the server, since the
 * table holds one page), or the selected rows.
 */
export function useSavedKeywordsExport(input: ExportSavedKeywordsInput) {
  const [exporting, setExporting] = useState(false);

  const exportFiltered = async (format: SavedKeywordsExportFormat) => {
    setExporting(true);
    try {
      const result = await exportSavedKeywords({ data: input });
      await runExport(format, result.rows);
    } catch (error) {
      toast.error(
        getStandardErrorMessage(
          error,
          getTranslation("saved_keywords.optic.export_failed"),
        ),
      );
    } finally {
      setExporting(false);
    }
  };

  const exportSelection = (
    format: SavedKeywordsExportFormat,
    rows: SavedKeywordRow[],
  ) => runExport(format, rows, "selection");

  return { exporting, exportFiltered, exportSelection };
}
