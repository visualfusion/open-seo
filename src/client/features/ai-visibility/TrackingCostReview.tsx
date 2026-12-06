import { useState } from "react";
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  type QueryClient,
} from "@tanstack/react-query";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/client/components/ui/field";
import {
  estimateAiVisibilityCost,
  runAiVisibilityCheck,
  setAiVisibilitySchedule,
} from "@/serverFunctions/ai-visibility";
import {
  type AiRun,
  type AiScheduleInterval,
  type AiTracker,
} from "@/shared/ai-visibility";
import { ScheduleField } from "@/client/features/rank-tracking/ScheduleField";
import {
  localScheduleTimeFrom,
  randomScheduleDate,
  withBrowserTimeZone,
} from "@/client/features/rank-tracking/scheduleTime";
import { useLocale } from "@/client/lib/i18n";
import {
  AiLoading,
  AiQueryError,
  aiMoney,
  aiVisibilityKey,
  localizedLiveRunDuration,
} from "./shared";

const costEstimateQueryOptions = ({
  projectId,
  mode,
  scheduleInterval,
  promptIds,
}: {
  projectId: string;
  mode: "check" | "schedule";
  scheduleInterval: AiScheduleInterval;
  promptIds?: string[];
}) =>
  queryOptions({
    queryKey: [
      ...aiVisibilityKey(projectId),
      "estimate",
      mode,
      scheduleInterval,
      promptIds,
    ],
    queryFn: () =>
      estimateAiVisibilityCost({
        data: {
          projectId,
          promptIds,
          scheduleInterval: mode === "schedule" ? scheduleInterval : undefined,
        },
      }),
    // Price the tracker as it is now each time the dialog opens, showing the
    // price the page preloaded while that runs.
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

/** Starts pricing a run before Run now is clicked, so the dialog opens on a price. */
export function prefetchRunNowCost(
  queryClient: QueryClient,
  projectId: string,
  tracker: AiTracker,
  promptIds?: string[],
) {
  void queryClient.prefetchQuery(
    costEstimateQueryOptions({
      projectId,
      mode: "check",
      scheduleInterval: tracker.scheduleInterval,
      promptIds,
    }),
  );
}

export function TrackingCostReview({
  projectId,
  tracker,
  mode,
  promptIds,
  onClose,
  onStarted,
}: {
  projectId: string;
  tracker: AiTracker;
  mode: "check" | "schedule";
  promptIds?: string[];
  onClose: () => void;
  onStarted: (run: AiRun | null) => void;
}) {
  const { t } = useLocale();
  const [scheduleInterval, setScheduleInterval] = useState<AiScheduleInterval>(
    tracker.scheduleInterval,
  );
  // Shown and edited in the browser's timezone; the server converts it to UTC.
  const [scheduleTime, setScheduleTime] = useState(() =>
    localScheduleTimeFrom(
      tracker.enabled && tracker.nextCheckAt
        ? new Date(tracker.nextCheckAt)
        : randomScheduleDate(),
    ),
  );
  const [scheduleTimeEdited, setScheduleTimeEdited] = useState(false);
  const estimate = useQuery({
    ...costEstimateQueryOptions({
      projectId,
      mode,
      scheduleInterval,
      promptIds,
    }),
    placeholderData: keepPreviousData,
  });
  const cost = estimate.data;
  // Run now collects live answers; scheduled runs use the cheaper queue.
  const runCostUsd =
    (mode === "check" ? cost?.runNowCostUsd : cost?.costUsd) ?? 0;
  const start = useMutation({
    mutationFn: async () => {
      if (!cost)
        throw new Error(
          t("ai_visibility.details.review_estimate_before_starting"),
        );
      if (mode === "schedule") {
        const result = await setAiVisibilitySchedule({
          data: {
            projectId,
            enabled: true,
            scheduleInterval,
            // An unchanged schedule keeps its next check.
            scheduleTime:
              !tracker.enabled ||
              scheduleTimeEdited ||
              scheduleInterval !== tracker.scheduleInterval
                ? withBrowserTimeZone(scheduleTime)
                : undefined,
          },
        });
        return result.run;
      }
      return runAiVisibilityCheck({
        data: {
          projectId,
          maxCostUsd: cost.runNowCostUsd,
          promptIds,
        },
      });
    },
    onSuccess: onStarted,
  });

  return (
    <GlassDialog
      closeButton
      busy={start.isPending}
      title={
        mode === "check"
          ? t("ai_visibility.run_now")
          : tracker.enabled
            ? t("ai_visibility.details.change_tracking_schedule")
            : t("ai_visibility.schedule_tracking")
      }
      onClose={onClose}
      actions={
        <>
          <Btn variant="quiet" disabled={start.isPending} onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn
            variant="primary"
            disabled={
              !cost ||
              // Approve only the current price, not the preloaded one
              // still being refreshed.
              estimate.isFetching ||
              cost.observations === 0
            }
            pending={start.isPending}
            onClick={() => start.mutate()}
          >
            {mode === "check"
              ? t("ai_visibility.run_now")
              : tracker.enabled
                ? t("ai_visibility.cost_save_schedule")
                : t("ai_visibility.details.start_tracking")}
          </Btn>
        </>
      }
    >
      {estimate.isPending ? (
        <AiLoading />
      ) : estimate.isError ? (
        <AiQueryError
          error={estimate.error}
          retry={() => {
            void estimate.refetch();
          }}
        />
      ) : (
        cost && (
          <>
            {mode === "schedule" && (
              <ScheduleField
                allowManual={false}
                schedule={scheduleInterval}
                onScheduleChange={(value) => {
                  if (value !== "manual") setScheduleInterval(value);
                }}
                scheduleTime={scheduleTime}
                onScheduleTimeChange={(time) => {
                  setScheduleTime(time);
                  setScheduleTimeEdited(true);
                }}
              />
            )}
            <Field>
              <FieldLabel>
                {mode === "schedule"
                  ? t("ai_visibility.details.cost_per_run")
                  : t("ai_visibility.details.cost")}
              </FieldLabel>
              <span className="text-2xl font-semibold tabular-nums">
                {aiMoney(runCostUsd)}
              </span>
              <FieldDescription>
                {/* No per-answer price: engines cost different amounts. */}
                {mode === "schedule"
                  ? t("ai_visibility.details.cost_schedule_desc", {
                      count: cost.observations,
                      answerLabel:
                        cost.observations === 1
                          ? t("ai_visibility.details.answer_word")
                          : t("ai_visibility.details.answers_word"),
                      cost: aiMoney(cost.monthlyCostUsd),
                      runs: cost.checksPerMonth,
                      runLabel:
                        cost.checksPerMonth === 1
                          ? t("ai_visibility.details.run_lower")
                          : t("ai_visibility.details.runs_lower"),
                    })
                  : t("ai_visibility.details.cost_live_desc", {
                      count: cost.observations,
                      answerLabel:
                        cost.observations === 1
                          ? t("ai_visibility.details.answer_word")
                          : t("ai_visibility.details.answers_word"),
                      duration: localizedLiveRunDuration(cost.observations, t),
                    })}
              </FieldDescription>
              {/* Pausing keeps the next check, so only a tracker never scheduled has none. */}
              {mode === "check" && tracker.nextCheckAt && (
                <FieldDescription>
                  {t("ai_visibility.details.scheduled_tracking_unchanged")}
                </FieldDescription>
              )}
            </Field>
            {start.error && <AiQueryError error={start.error} />}
          </>
        )
      )}
    </GlassDialog>
  );
}
