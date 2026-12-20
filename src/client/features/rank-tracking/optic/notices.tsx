import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  WarningIcon,
  ClockIcon,
  CreditCardIcon,
  LockIcon,
} from "@phosphor-icons/react";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { getScheduledRankChecksPaused } from "@/serverFunctions/rank-tracking";
import { SUBSCRIBE_ROUTE } from "@/shared/billing";
import {
  isOutOfCreditsRunError,
  isUnsupportedLocationRunError,
  QUEUED_CHECK_COPY,
  RANK_CHECK_DELAYED_ERROR,
} from "@/shared/rank-tracking";
import type { useRankRunPolling } from "../useRankRunPolling";
import { useLocale } from "@/client/lib/i18n";
import { ExternalTextLink, Notice, WHAT_CHANGED_URL } from "./cells";

/**
 * Why scheduled checks haven't started: paused by ops during a provider
 * outage, or queued because the scheduler is running behind. Free plans never
 * run scheduled checks, so they get the upgrade notice instead.
 */
export function ScheduledChecksNotice({
  hasScheduledCheck,
  queued,
}: {
  hasScheduledCheck: boolean;
  /** Scheduled checks past their time that haven't started. */
  queued: number;
}) {
  const { t } = useLocale();
  const affected = useHostedPlanGate() === "paid" && hasScheduledCheck;
  const { data: paused } = useQuery({
    queryKey: ["scheduledRankChecksPaused"],
    queryFn: () => getScheduledRankChecksPaused(),
    enabled: affected,
  });
  if (!affected) return null;
  if (paused) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("ranks.alerts.paused_bold")}
      >
        {t("ranks.alerts.paused_desc").trimStart()}
      </Notice>
    );
  }
  if (queued === 0) return null;
  return queued === 1 ? (
    <Notice
      icon={ClockIcon}
      title={t("ranks.details.scheduled_check_queued_one")}
    >
      {QUEUED_CHECK_COPY}
    </Notice>
  ) : (
    <Notice
      icon={ClockIcon}
      title={t("ranks.details.scheduled_check_queued_many", { count: queued })}
    >
      {t("ranks.details.scheduled_checks_queued_desc")}
    </Notice>
  );
}

export function FreePlanNotice() {
  const { t } = useLocale();
  return (
    <Notice
      tone="warn"
      icon={LockIcon}
      title={t("ranks.details.free_plan_no_checks")}
      action={
        <Link
          className="o-btn o-btn-secondary o-sm"
          to={SUBSCRIBE_ROUTE}
          search={{ upgrade: true }}
        >
          {t("ranks.details.upgrade_plan")}
        </Link>
      }
    />
  );
}

/** What the latest check needs you to know: running, delayed, stale, failed or incomplete. */
export function RunNotice({
  run,
}: {
  run: ReturnType<typeof useRankRunPolling>;
}) {
  const { t } = useLocale();
  if (!run) return null;

  if (run.maybeStale) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("ranks.alerts.run_stale")}
      />
    );
  }
  if (run.isDelayed) {
    return (
      <Notice
        tone="warn"
        icon={ClockIcon}
        title={t("ranks.alerts.delayed_run_title")}
      >
        {t("ranks.alerts.delayed_run_desc")}
      </Notice>
    );
  }
  if (run.status === "pending" || run.status === "running") {
    return (
      <Notice icon={ClockIcon} title={t("ranks.alerts.run_takes_hour_bold")}>
        {t("ranks.alerts.run_takes_hour_desc")}{" "}
        <ExternalTextLink href={WHAT_CHANGED_URL}>
          {t("ranks.alerts.changes_link")}
        </ExternalTextLink>
      </Notice>
    );
  }
  if (run.status === "failed" && isOutOfCreditsRunError(run.errorMessage)) {
    return (
      <Notice
        tone="bad"
        icon={CreditCardIcon}
        title={`${t("ranks.alerts.run_insufficient_credits")}.`}
        action={<GetCreditsButton />}
      >
        {t("ranks.details.not_enough_credits_desc")}
      </Notice>
    );
  }
  if (
    run.status === "failed" &&
    isUnsupportedLocationRunError(run.errorMessage)
  ) {
    const codeMatch = run.errorMessage?.match(/location code (\d+)/);
    return (
      <Notice
        tone="bad"
        icon={WarningIcon}
        title={`${t("ranks.alerts.run_insufficient_credits")}.`}
      >
        {codeMatch
          ? t("ranks.details.unsupported_location_error", {
              code: codeMatch[1],
            })
          : run.errorMessage}
      </Notice>
    );
  }
  if (
    run.status === "failed" &&
    run.errorMessage === RANK_CHECK_DELAYED_ERROR
  ) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("ranks.alerts.delayed_error_title")}
      >
        {t("ranks.alerts.delayed_error_desc")}
      </Notice>
    );
  }
  if (run.status === "failed") {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("ranks.alerts.run_couldnt_finish_bold")}
      >
        {t("ranks.alerts.run_couldnt_finish_desc")}{" "}
        <ExternalTextLink href={WHAT_CHANGED_URL}>
          {t("ranks.alerts.changes_link")}
        </ExternalTextLink>
      </Notice>
    );
  }
  // A completed run only has an error message when some checks have no result.
  if (run.status === "completed" && run.errorMessage) {
    return (
      <Notice
        tone="warn"
        icon={WarningIcon}
        title={t("ranks.alerts.run_incomplete_bold")}
      >
        {t("ranks.alerts.run_incomplete_desc")}{" "}
        <ExternalTextLink href={WHAT_CHANGED_URL}>
          {t("ranks.alerts.changes_link")}
        </ExternalTextLink>
      </Notice>
    );
  }
  return null;
}
