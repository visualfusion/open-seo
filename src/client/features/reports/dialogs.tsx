import { useId } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, ArrowSquareOutIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { ConfirmAction, Switch } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { formatRelativeTime } from "@/client/lib/relative-time";
import {
  shareReport,
  unshareReport,
  type ReportListItem,
} from "@/serverFunctions/reports";
import { sharePath } from "@/shared/report-share";
import { reportQueryKey, reportsQueryKey } from "./shared";
import { copyText } from "@/client/lib/clipboard";
import { useLocale } from "@/client/lib/i18n";

/** Reports have no version history and no undo, so deletes are confirmed by name. */
export function DeleteReportDialog({
  title,
  pending,
  onClose,
  onConfirm,
}: {
  title: string;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useLocale();
  return (
    <ConfirmAction
      title={t("reports.delete_report_confirm_title", { title })}
      confirmLabel={t("reports.delete_report")}
      pending={pending}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {t("reports.delete_report_optic_desc")}
    </ConfirmAction>
  );
}

/**
 * The public-link toggle. The link is built from the browser's own origin, so
 * the same report shares correctly from app.openseo.so and from a self-hosted
 * hostname without the server knowing either.
 */
export function ShareReportDialog({
  report,
  onClose,
}: {
  report: Pick<
    ReportListItem,
    "id" | "projectId" | "title" | "shareToken" | "sharedAt"
  >;
  onClose: () => void;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const id = useId();
  const { projectId, id: reportId } = report;
  // Share and unshare in one mutation, keyed by the state the toggle is moving
  // to. The response goes straight into the report query so the link shows
  // without waiting for a refetch; the list is invalidated because its rows
  // carry the same metadata.
  const mutation = useMutation({
    meta: { errorToast: false },
    mutationFn: (shared: boolean) =>
      shared
        ? shareReport({ data: { projectId, reportId } })
        : unshareReport({ data: { projectId, reportId } }),
    onSuccess: (result) => {
      // No client event: the service captures report:shared and
      // report:unshared server-side, and a second one would double the count.
      queryClient.setQueryData(
        reportQueryKey(projectId, reportId),
        (previous: ReportListItem | undefined) =>
          previous ? { ...previous, ...result } : previous,
      );
      void queryClient.invalidateQueries({
        queryKey: reportsQueryKey(projectId),
      });
    },
  });
  const shared = Boolean(report.shareToken);
  const url = report.shareToken
    ? `${window.location.origin}${sharePath(report.shareToken)}`
    : "";

  const copy = async () => {
    try {
      await copyText(url);
      toast.success(t("reports.link_copied"));
    } catch {
      toast.error(t("reports.couldnt_copy_clipboard"));
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="o-area-reports-pop gap-5 p-6 sm:max-w-lg"
        showCloseButton={false}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <DialogTitle className="o-rp-dlg-title">
            {t("reports.share_report_title")}
          </DialogTitle>
          <DialogDescription className="o-dialog-body truncate">
            {report.title}
          </DialogDescription>
        </div>

        <div className="o-rp-share">
          <div className="o-toggle-row">
            <span>
              <b id={`${id}-label`}>{t("reports.public_link")}</b>
              <small id={`${id}-help`}>
                {shared
                  ? t("reports.share_desc_public_optic")
                  : t("reports.share_desc_private")}
              </small>
            </span>
            {/* The toggle follows the click while the request is in flight;
                a switch that sits in its old position reads as broken. */}
            <Switch
              id={id}
              aria-labelledby={`${id}-label`}
              aria-describedby={`${id}-help`}
              checked={mutation.isPending ? mutation.variables : shared}
              disabled={mutation.isPending}
              onCheckedChange={(checked) => mutation.mutate(checked)}
            />
          </div>

          {shared ? (
            <div className="o-rp-share-link">
              <div className="o-rp-share-row">
                <div className="o-field">
                  <input
                    readOnly
                    value={url}
                    aria-label={t("reports.share_link_aria")}
                    onFocus={(event) => event.target.select()}
                  />
                </div>
                <a
                  className="o-btn o-btn-secondary o-icon-btn"
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("reports.open_link")}
                  title={t("reports.open_link")}
                >
                  <ArrowSquareOutIcon aria-hidden />
                </a>
                <button
                  type="button"
                  className="o-btn o-btn-primary"
                  onClick={() => void copy()}
                >
                  <CopyIcon aria-hidden />
                  {t("reports.copy_link")}
                </button>
              </div>
              <p className="o-rp-share-note">
                {t("reports.share_footer_note")}
                {report.sharedAt
                  ? t("reports.link_created", {
                      time: formatRelativeTime(report.sharedAt, locale),
                    })
                  : ""}
              </p>
            </div>
          ) : null}
        </div>

        {/* In place rather than a toast: the message belongs next to the
            toggle that would not move. */}
        {mutation.isError ? (
          <p className="o-rp-error" role="alert">
            {getStandardErrorMessage(mutation.error, t("reports.share_error"))}
          </p>
        ) : null}

        <div className="o-dialog-actions">
          <button type="button" className="o-btn o-btn-quiet" onClick={onClose}>
            {t("reports.done")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
