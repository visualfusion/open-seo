import { Link } from "@tanstack/react-router";
import { CalendarBlankIcon, WarningIcon } from "@phosphor-icons/react";
import { fmtInt } from "@/client/components/optic";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { useLocale } from "@/client/lib/i18n";
import {
  AuditSkipReason as Skip,
  AuditTrigger,
  estimateAuditReservation,
} from "@/shared/audit-schedule";
import { AuditStatus } from "@/shared/audit-status";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";
import type { useLaunchController } from "./launch/useLaunchController";
import { ConfigureAuditSchedule } from "./AuditScheduleDialog";

const settingsFailureKeys = {
  [Skip.RendererUnavailable]:
    "audit.details.optic.schedule.skip_renderer_unavailable",
  [Skip.ProviderUnavailable]:
    "audit.details.optic.schedule.skip_provider_unavailable",
  [Skip.InvalidSettings]: "audit.details.optic.schedule.skip_invalid_settings",
  [Skip.StartFailed]: "audit.details.optic.schedule.skip_start_failed",
} as const;

export function AuditScheduleSummary({
  projectId,
  controller,
}: {
  projectId: string;
  controller: ReturnType<typeof useLaunchController>;
}) {
  const { locale, t } = useLocale();
  const { scheduleQuery, historyQuery } = controller;
  const data = scheduleQuery.data;
  if (!data)
    return (
      <div className="o-audit-schedule">
        {scheduleQuery.isError ? (
          t("audit.details.optic.schedule.load_error")
        ) : (
          <span className="o-ghost" style={{ width: 200, height: 12 }} />
        )}
      </div>
    );
  const { schedule, capacity, tier, paused } = data;
  const enabled = !!schedule?.nextRunAt;
  const overdue =
    schedule?.nextRunAt && Date.parse(schedule.nextRunAt) <= Date.now();
  const running = historyQuery.data?.find(
    (row) => row.status === AuditStatus.Running,
  );
  const reason = enabled ? schedule.lastSkipReason : null;
  const remaining = capacity
    ? Math.max(0, capacity.limit - capacity.used)
    : null;
  let message;
  let action;
  if (running?.trigger === AuditTrigger.Scheduled || (overdue && running)) {
    message =
      running.trigger === AuditTrigger.Scheduled
        ? t("audit.details.optic.scheduled_audit_running")
        : t("audit.details.optic.schedule.other_audit_running");
    action = (
      <Link
        className="o-ws-link"
        to="/p/$projectId/audit"
        params={{ projectId }}
        search={{ auditId: running.id, tab: "issues" }}
      >
        {t("audit.details.optic.view_audit")}
      </Link>
    );
  } else if (enabled && tier === "free") {
    message = t("audit.details.optic.schedule.saved_free_plan");
    action = (
      <Link
        className="o-ws-link"
        to={SUBSCRIBE_ROUTE}
        search={{ upgrade: true }}
      >
        {t("audit.details.optic.schedule.upgrade_plan")}
      </Link>
    );
  } else if (enabled && paused) {
    message = t("audit.details.optic.schedule.paused");
  } else if (
    enabled &&
    remaining !== null &&
    remaining < estimateAuditReservation(schedule).units
  ) {
    message = t("audit.details.optic.schedule.no_room");
    action = (
      <a className="o-ws-link" href="#audits-title">
        {t("audit.details.optic.schedule.review_audits")}
      </a>
    );
  } else if (overdue) {
    message = t("audit.details.optic.schedule.waiting_overdue");
  } else if (reason === Skip.InsufficientCredits) {
    message = t("audit.details.optic.schedule.skip_insufficient_credits");
    action = <GetCreditsButton />;
  } else if (reason === Skip.CapacityReached) {
    message = t("audit.details.optic.schedule.skip_capacity_reached");
  } else if (reason === Skip.PlanRequired) {
    message = t("audit.details.optic.schedule.skip_plan_required");
  } else if (reason) {
    message = t(settingsFailureKeys[reason]);
    if (reason !== Skip.StartFailed)
      action = <ConfigureAuditSchedule projectId={projectId} review />;
  }
  const next = schedule?.nextRunAt;
  return (
    <div className="o-audit-schedule">
      <div>
        <CalendarBlankIcon aria-hidden />
        {enabled ? (
          <>
            <b>
              {schedule.scheduleInterval === "weekly"
                ? t("audit.details.optic.schedule.interval_weekly")
                : t("audit.details.optic.schedule.interval_monthly")}
            </b>
            {next && !overdue && !paused && tier !== "free" ? (
              <span>
                {t("audit.details.optic.schedule.next_audit", {
                  date: new Date(next).toLocaleString(locale, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    timeZoneName: "short",
                  }),
                })}
              </span>
            ) : null}
          </>
        ) : (
          <span>{t("audit.details.optic.schedule.manual_only_note")}</span>
        )}
        {remaining !== null && capacity ? (
          <span className="o-audit-space">
            {t("audit.details.optic.schedule.units_available", {
              remaining: fmtInt(remaining),
              limit: fmtInt(capacity.limit),
            })}
          </span>
        ) : null}
      </div>
      {message ? (
        <div role="status">
          <WarningIcon aria-hidden />
          <span>{message}</span>
          {action}
        </div>
      ) : null}
    </div>
  );
}
