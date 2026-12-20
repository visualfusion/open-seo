import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { WarningIcon, PlayIcon } from "@phosphor-icons/react";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { GlassDialog, JobMeter, Spinner } from "@/client/components/optic";
import {
  startLocalCheck,
  type getLocalTracker,
} from "@/serverFunctions/local-seo";
import { LocalCheckTrigger } from "@/shared/local-seo";
import { formatLocalCost, plural } from "./LocalParts";

type TrackerData = Awaited<ReturnType<typeof getLocalTracker>>;

// The workflow runs a keyword's points in waves of six live searches, each
// wave ~3-5 s, so a check takes about five seconds per wave.
function checkDurationLabel(
  keywords: number,
  points: number,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const seconds = keywords * Math.ceil(points / 6) * 5;
  if (seconds < 60) return t("local_seo.duration_under_minute");
  const minutes = Math.ceil(seconds / 60);
  return minutes === 1
    ? t("local_seo.duration_minute")
    : t("local_seo.duration_minutes", { count: minutes });
}

/** A check in progress, where "Check rankings" was. */
export function CheckMeter({
  data,
  checkId,
}: {
  data: TrackerData;
  checkId: string;
}) {
  const { locale, t } = useLocale();
  const { checks, estimate, scans } = data;
  const scheduled =
    checks.find((check) => check.id === checkId)?.trigger ===
    LocalCheckTrigger.Scheduled;
  const done = scans
    .filter((scan) => scan.checkId === checkId)
    .reduce((total, scan) => total + (scan.summary?.completed ?? 0), 0);
  const duration = scheduled
    ? t("local_seo.duration_few_minutes")
    : checkDurationLabel(estimate.keywords, estimate.points, t);
  return (
    <JobMeter
      label={t("local_seo.checking_short")}
      done={done}
      total={estimate.searches}
      unit={t("local_seo.searches_unit")}
      title={t("local_seo.checking_meter_title", {
        keywords: plural(
          estimate.keywords,
          t("local_seo.keyword_singular"),
          t("local_seo.keyword_plural"),
          locale,
        ),
        points: plural(
          estimate.points,
          t("local_seo.point_singular"),
          t("local_seo.point_plural"),
          locale,
        ),
        duration,
      })}
    />
  );
}

/** Asks before a check: what runs, how long it takes, what it costs. */
export function CheckDialog({
  projectId,
  data,
  onClose,
  onStarted,
}: {
  projectId: string;
  data: TrackerData;
  onClose: () => void;
  onStarted: () => void;
}) {
  const { locale, t } = useLocale();
  const { tracker, estimate } = data;
  const queryClient = useQueryClient();
  // One id per dialog, so a double click can't start two checks.
  const [requestId] = useState(() => uuidv4());
  const start = useMutation({
    mutationFn: () =>
      startLocalCheck({
        data: {
          projectId,
          trackerId: tracker.id,
          requestId,
          maxCostCredits: estimate.costCredits,
        },
      }),
    // The error shows inside the dialog.
    meta: { errorToast: false },
    onSuccess: async () => {
      onStarted();
      await queryClient.invalidateQueries({
        queryKey: ["localSeo", projectId],
      });
    },
  });
  const outOfCredits = getErrorCode(start.error) === "INSUFFICIENT_CREDITS";
  const cost = formatLocalCost(estimate.costUsd);
  return (
    <GlassDialog
      className="o-area-local-seo"
      title={
        estimate.keywords === 1
          ? t("local_seo.confirm_check_title_one")
          : t("local_seo.confirm_check_title_many", {
              count: estimate.keywords,
            })
      }
      description={
        tracker.scheduleInterval !== "manual"
          ? t("local_seo.confirm_check_desc_scheduled", {
              title: tracker.title,
            })
          : t("local_seo.confirm_check_desc", {
              title: tracker.title,
            })
      }
      onClose={onClose}
      busy={start.isPending}
      actions={
        <>
          <button
            type="button"
            className="o-btn o-btn-quiet"
            disabled={start.isPending}
            onClick={onClose}
          >
            {t("common.cancel")}
          </button>
          {outOfCredits ? (
            <GetCreditsButton />
          ) : (
            <button
              type="button"
              className="o-btn o-btn-primary"
              disabled={start.isPending}
              onClick={() => start.mutate()}
            >
              {start.isPending ? (
                <Spinner size="xs" />
              ) : (
                <PlayIcon aria-hidden />
              )}
              {t("local_seo.run_check")}
            </button>
          )}
        </>
      }
    >
      <dl className="o-ls-sum">
        <div>
          <dt>{t("local_seo.searches_label")}</dt>
          <dd className="o-tnum">
            {t("local_seo.searches_formula", {
              keywords: estimate.keywords,
              kwLabel:
                estimate.keywords === 1
                  ? t("local_seo.keyword_singular")
                  : t("local_seo.keyword_plural"),
              points: estimate.points,
              ptLabel:
                estimate.points === 1
                  ? t("local_seo.point_singular")
                  : t("local_seo.point_plural"),
            })}{" "}
            <b>
              {estimate.searches.toLocaleString(
                locale === "de" ? "de-DE" : "en-US",
              )}
            </b>
          </dd>
        </div>
        <div>
          <dt>{t("local_seo.takes_label")}</dt>
          <dd>{checkDurationLabel(estimate.keywords, estimate.points, t)}</dd>
        </div>
        <div>
          <dt>{t("local_seo.costs_up_to")}</dt>
          <dd>
            <b className="o-tnum">{cost}</b>
          </dd>
        </div>
      </dl>
      {start.isError ? (
        <p className="o-error-strip o-ls-strip" role="alert">
          <WarningIcon aria-hidden />
          <span>
            {getStandardErrorMessage(
              start.error,
              t("local_seo.check_start_failed"),
            )}
          </span>
        </p>
      ) : null}
    </GlassDialog>
  );
}
