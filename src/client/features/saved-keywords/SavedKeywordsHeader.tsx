import { useState } from "react";
import { ArrowClockwiseIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { fmtInt, Spinner } from "@/client/components/optic";

/**
 * The page's own actions: bring in a list, or refresh every keyword's numbers
 * (paid, so it asks first).
 */
export function SavedKeywordsHeadActions({
  total,
  refreshing,
  onImport,
  onRefreshMetrics,
}: {
  /** Every saved keyword in the project; null while it loads. */
  total: number | null;
  refreshing: boolean;
  onImport: () => void;
  onRefreshMetrics: () => void;
}) {
  const { t } = useLocale();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm"
        onClick={onImport}
      >
        <UploadSimpleIcon aria-hidden />
        {t("saved_keywords.optic.import_button")}
      </button>
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm"
        title={
          refreshing
            ? t("saved_keywords.optic.updating_stats_title")
            : t("saved_keywords.optic.update_stats_title")
        }
        // Busy, not disabled: the spinner stays at full strength.
        aria-busy={refreshing}
        disabled={total === null}
        onClick={() => {
          if (!refreshing) setConfirming(true);
        }}
      >
        {refreshing ? (
          <Spinner size="xs" />
        ) : (
          <ArrowClockwiseIcon aria-hidden />
        )}
        {t("saved_keywords.optic.update_stats_button")}
      </button>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent
          className="o-area-saved-keywords o-sk-dialog gap-0 p-0 sm:max-w-md"
          showCloseButton={false}
        >
          <div className="o-sk-dialog-head">
            <DialogTitle className="o-sk-dialog-title">
              {total === 1
                ? t("saved_keywords.optic.confirm_update_one")
                : t("saved_keywords.optic.confirm_update_many", {
                    count: fmtInt(total ?? 0),
                  })}
            </DialogTitle>
            <DialogDescription className="o-dialog-body">
              {t("saved_keywords.optic.confirm_update_desc")}
            </DialogDescription>
          </div>
          <div className="o-dialog-actions o-sk-dialog-foot">
            <button
              type="button"
              className="o-btn o-btn-quiet"
              onClick={() => setConfirming(false)}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="o-btn o-btn-primary"
              onClick={() => {
                setConfirming(false);
                onRefreshMetrics();
              }}
            >
              {t("saved_keywords.optic.update_stats_button")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
