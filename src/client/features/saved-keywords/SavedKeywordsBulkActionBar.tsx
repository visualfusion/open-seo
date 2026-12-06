import { CopyIcon, TagIcon, TrashIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  copyLines,
  ExportMenu,
  fmtInt,
  SelectionDock,
} from "@/client/components/optic";
import type { SavedKeywordRow } from "@/types/keywords";
import type { SavedKeywordsExportFormat } from "./useSavedKeywordsExport";

/** The selection bar: tag, export, copy or delete the selected keywords. */
export function SavedKeywordsDock({
  selectedRows,
  pageCount,
  onTag,
  onExport,
  onDelete,
  onClear,
}: {
  selectedRows: SavedKeywordRow[];
  /** Rows on this page: the most a selection can hold. */
  pageCount: number;
  onTag: () => void;
  onExport: (format: SavedKeywordsExportFormat) => void;
  onDelete: () => void;
  onClear: () => void;
}) {
  const { t } = useLocale();
  const count = selectedRows.length;
  return (
    <SelectionDock count={count} total={pageCount} onClear={onClear}>
      <button type="button" className="o-btn o-btn-quiet" onClick={onTag}>
        <TagIcon aria-hidden />
        <span className="o-t">{t("saved_keywords.bulk.tag_button")}</span>
      </button>
      <ExportMenu
        trigger="dock"
        label={
          count === 1
            ? t("keywords.optic.export_selected_one")
            : t("keywords.optic.export_selected_many", {
                count: fmtInt(count),
              })
        }
        onExport={onExport}
      />
      <button
        type="button"
        className="o-btn o-btn-quiet"
        onClick={() => void copyLines(selectedRows.map((row) => row.keyword))}
      >
        <CopyIcon aria-hidden />
        <span className="o-t">{t("ui.copy_button.copy")}</span>
      </button>
      <span className="o-bar-sep" aria-hidden />
      <button
        type="button"
        className="o-btn o-btn-quiet o-btn-danger"
        onClick={onDelete}
      >
        <TrashIcon aria-hidden />
        <span className="o-t">{t("common.delete")}</span>
      </button>
    </SelectionDock>
  );
}
