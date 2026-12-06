import { ConfirmAction, fmtInt } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { devicesCount } from "@/shared/rank-tracking";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";

/* Confirmations for the rank-tracking pages: one question, what happens, two buttons. */

export function RemoveDialog({
  open,
  count,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  count: number;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;
  return (
    <ConfirmAction
      title={t(
        count === 1
          ? "ranks.details.stop_tracking_one"
          : "ranks.details.stop_tracking_many",
        { count },
      )}
      confirmLabel={t(
        count === 1
          ? "ranks.table_ext.remove_confirm_one"
          : "ranks.table_ext.remove_confirm_many",
        { count },
      )}
      pending={pending}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {t("ranks.details.stop_tracking_desc")}
    </ConfirmAction>
  );
}

export function CheckDialog({
  open,
  keywordCount,
  devices,
  costUsd,
  isScheduled,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  keywordCount: number;
  devices: RankTrackingConfig["devices"];
  /** Server estimate; it prices each keyword's text (operators cost 5x). */
  costUsd: number | undefined;
  isScheduled: boolean;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;
  const dc = devicesCount(devices);
  const kwNoun = t(
    keywordCount === 1
      ? "ranks.details.keyword_singular"
      : "ranks.details.keyword_plural",
  );
  const devNoun = t(
    dc === 1 ? "ranks.details.device_singular" : "ranks.details.device_plural",
  );
  return (
    <ConfirmAction
      className="o-area-rank-tracking"
      title={t(
        keywordCount === 1
          ? "ranks.details.check_now_one"
          : "ranks.details.check_now_many",
        { count: keywordCount },
      )}
      confirmLabel={t("ranks.modals.check_confirm_button")}
      tone="default"
      pending={pending}
      onConfirm={onConfirm}
      onClose={onClose}
      extra={
        <dl className="rt-cost">
          <div>
            <dt>{t("ranks.details.checks_label")}</dt>
            <dd>
              {keywordCount} {kwNoun} × {dc} {devNoun}
            </dd>
          </div>
          {costUsd != null ? (
            <div>
              <dt>{t("ranks.modals.check_confirm_cost_up_to")}</dt>
              <dd>${costUsd.toFixed(2)}</dd>
            </div>
          ) : null}
        </dl>
      }
    >
      {t("ranks.details.check_duration_copy")}
      {isScheduled ? ` ${t("ranks.details.scheduled_unchanged")}` : null}
    </ConfirmAction>
  );
}

export function RefreshStatsDialog({
  open,
  keywordCount,
  onConfirm,
  onClose,
}: {
  open: boolean;
  keywordCount: number;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!open) return null;
  return (
    <ConfirmAction
      title={t("ranks.details.update_stats_title")}
      confirmLabel={t("ranks.details.update_stats_confirm")}
      tone="default"
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {t(
        keywordCount === 1
          ? "ranks.details.update_stats_body_one"
          : "ranks.details.update_stats_body_many",
        { count: fmtInt(keywordCount) },
      )}
    </ConfirmAction>
  );
}

export function ArchiveDialog({
  target,
  pending,
  onConfirm,
  onClose,
}: {
  target: { id: string; domain: string } | null;
  pending: boolean;
  onConfirm: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  if (!target) return null;
  return (
    <ConfirmAction
      title={`${t("ranks.details.archive_value", { v1: target.domain })}?`}
      confirmLabel={t("ranks.details.archive_domain")}
      pending={pending}
      onConfirm={() => onConfirm(target.id)}
      onClose={onClose}
    >
      {t("ranks.details.archive_desc")}
    </ConfirmAction>
  );
}
