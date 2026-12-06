import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { CheckIcon, ArrowSquareOutIcon } from "@phosphor-icons/react";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  closeExportToSheetsModal,
  openGoogleSheetsTab,
  useExportToSheetsModalState,
} from "@/client/lib/exportToSheets";
import { useLocale } from "@/client/lib/i18n";

export function ExportToSheetsModal() {
  const { t } = useLocale();
  const state = useExportToSheetsModalState();
  // Close any stale modal when the user navigates away mid-flow. Deps must
  // be `[pathname]` only — adding `isOpen` would close the modal the instant
  // it opens (the effect would fire on the open->true transition).
  const pathname = useLocation({ select: (l) => l.pathname });
  useEffect(() => {
    closeExportToSheetsModal();
  }, [pathname]);

  if (!state.isOpen) return null;

  const { rowCount } = state;

  const handleOpenSheet = () => {
    openGoogleSheetsTab();
    closeExportToSheetsModal();
  };

  return (
    <GlassDialog
      closeButton
      className="[--o-dialog-title-h:32px]"
      onClose={closeExportToSheetsModal}
      title={
        <span className="flex items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckIcon className="size-4" aria-hidden />
          </span>
          {rowCount === 1
            ? t("ui.sheets_modal.copied_title_one")
            : t("ui.sheets_modal.copied_title", { rows: rowCount })}
        </span>
      }
      description={t("ui.details.open_a_new_google_fill_it")}
      actions={
        <Btn variant="primary" onClick={handleOpenSheet}>
          {t("ui.sheets_modal.open_sheets")}
          <ArrowSquareOutIcon aria-hidden />
        </Btn>
      }
    />
  );
}
