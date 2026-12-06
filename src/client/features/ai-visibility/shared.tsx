import { useEffect, useRef } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { WarningIcon, ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Spinner as OpticSpinner } from "@/client/components/optic";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { getCurrentLocale, getTranslation, useLocale } from "@/client/lib/i18n";
import {
  getAiResearchSetup,
  getAiVisibilityRun,
  getAiVisibilityTracker,
  getAiVisibilityTrend,
  getAiVisibilityResults,
  listAiResearchKeywords,
} from "@/serverFunctions/ai-visibility";
import {
  aiLiveRunDuration,
  type AiEngine,
  type AiObservationStatus,
  type AiRun,
  type AiScheduleInterval,
  type AiTrackerState,
} from "@/shared/ai-visibility";

export const aiVisibilityKey = (projectId: string) => [
  "aiVisibility",
  projectId,
];

export const isRunPending = (run: AiRun | null | undefined) =>
  run?.status === "running" || run?.status === "queued";

export const aiTrackerQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: [...aiVisibilityKey(projectId), "tracker"],
    queryFn: async ({ client, queryKey }) => {
      const before = client.getQueryData<AiTrackerState>(queryKey);
      const state = await getAiVisibilityTracker({ data: { projectId } });
      // Answers, trend and sources read while a run was collecting are
      // incomplete, wherever they were read (a hover preload, another tab), so
      // the read that first sees the run finish refreshes them.
      const finished = state.recentRuns.some(
        (run) =>
          !isRunPending(run) &&
          before?.recentRuns.some(
            (prior) => prior.id === run.id && isRunPending(prior),
          ),
      );
      if (finished) {
        void client.invalidateQueries({
          queryKey: [...aiVisibilityKey(projectId), "results"],
        });
        void client.invalidateQueries({
          queryKey: [...aiVisibilityKey(projectId), "sources"],
        });
      }
      return state;
    },
    // Fresh enough that a page mounting right after its loader read it, or
    // after a hover preload, does not read it again.
    staleTime: 10_000,
  });

export const aiResearchSetupQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: [...aiVisibilityKey(projectId), "researchSetup"],
    queryFn: () => getAiResearchSetup({ data: { projectId } }),
    refetchInterval: (query) =>
      query.state.data?.status === "running" ? 3000 : false,
  });

export const aiResearchKeywordsQueryOptions = (projectId: string) =>
  queryOptions({
    queryKey: [...aiVisibilityKey(projectId), "researchKeywords"],
    queryFn: () => listAiResearchKeywords({ data: { projectId } }),
  });

type AiTrendDays = 7 | 28 | 90;

/** Long enough to show a trend on a weekly schedule. */
export const DEFAULT_AI_TREND_DAYS: AiTrendDays = 28;

export const aiTrendQueryOptions = (projectId: string, days: AiTrendDays) =>
  queryOptions({
    queryKey: [...aiVisibilityKey(projectId), "results", "trend", days],
    queryFn: () => getAiVisibilityTrend({ data: { projectId, days } }),
  });

/** Every answer in a run, so each prompt can show its per-engine result. */
export const aiRunResultsQueryOptions = (
  projectId: string,
  runId: string | undefined,
) =>
  queryOptions({
    queryKey: [...aiVisibilityKey(projectId), "results", "all", runId],
    queryFn: async () => {
      const result = await getAiVisibilityResults({
        data: { projectId, runId, branded: "all" },
      });
      return result.rows;
    },
    enabled: Boolean(runId),
  });

export const aiPromptHistoryQueryOptions = (
  projectId: string,
  promptId: string,
) =>
  queryOptions({
    queryKey: [...aiVisibilityKey(projectId), "results", "history", promptId],
    // Read every answer of the latest 50 runs so engine ordering cannot hide
    // a newer execution from the selector.
    queryFn: () =>
      getAiVisibilityResults({
        data: { projectId, promptId, includeHistory: true, branded: "all" },
      }),
  });

export function useAiVisibilityTracker(projectId: string) {
  return useQuery(aiTrackerQueryOptions(projectId));
}

export function useAiRunProgress(projectId: string, initialRun: AiRun | null) {
  const queryClient = useQueryClient();
  const runId = initialRun?.id;
  const query = useQuery({
    queryKey: [...aiVisibilityKey(projectId), "run", runId],
    queryFn: () => getAiVisibilityRun({ data: { projectId, runId: runId! } }),
    enabled: Boolean(runId),
    initialData: initialRun ?? undefined,
    // A finished run never changes, so only an unfinished one is read again.
    staleTime: (current) => (isRunPending(current.state.data) ? 0 : Infinity),
    refetchInterval: (current) => {
      const run = current.state.data;
      return run && isRunPending(run)
        ? Math.max(4, run.pollAfterSeconds) * 1000
        : false;
    },
  });
  const run = query.data ?? initialRun;
  const previous = useRef(run);
  // Refresh what an unfinished run writes as its answers arrive. Once it
  // finishes, re-read the tracker, which sees the finish and refreshes the
  // answers itself. Polls that bring nothing new keep the same run object, and
  // a run that was already finished when the page opened changes nothing, so
  // neither reads anything again.
  useEffect(() => {
    const before = previous.current;
    previous.current = run;
    if (run === before || run?.id !== before?.id || !isRunPending(before))
      return;
    if (!isRunPending(run)) {
      void queryClient.invalidateQueries({
        queryKey: [...aiVisibilityKey(projectId), "tracker"],
      });
      return;
    }
    void queryClient.invalidateQueries({
      queryKey: [...aiVisibilityKey(projectId), "results"],
    });
    void queryClient.invalidateQueries({
      queryKey: [...aiVisibilityKey(projectId), "sources"],
    });
  }, [projectId, queryClient, run]);
  return { run, error: query.error };
}

/**
 * A failed load or save, as a strip with a retry. Out of credits, a retry
 * can't succeed, so it offers credits instead.
 */
export function AiQueryError({
  error,
  retry,
  retrying = false,
}: {
  error: unknown;
  retry?: () => void;
  retrying?: boolean;
}) {
  const { t } = useLocale();
  const outOfCredits = getErrorCode(error) === "INSUFFICIENT_CREDITS";
  return (
    <div className="o-error-strip av-error" role="alert">
      <WarningIcon aria-hidden />
      <span>
        {outOfCredits
          ? t("ai_visibility.details.out_of_credits_period")
          : getStandardErrorMessage(
              error,
              t("ai_visibility.details.could_not_load_ai_try_again"),
            )}
      </span>
      {outOfCredits ? (
        <GetCreditsButton />
      ) : retry ? (
        <button
          type="button"
          className="o-btn o-btn-secondary o-sm"
          disabled={retrying}
          onClick={retry}
        >
          {retrying ? (
            <OpticSpinner size="xs" />
          ) : (
            <ArrowClockwiseIcon aria-hidden />
          )}
          {t("ui.error_boundary.try_again")}
        </button>
      ) : null}
    </div>
  );
}

/** A page or panel that couldn't load at all: icon, title, reason, retry. */
export function AiLoadFailed({
  title,
  error,
  retry,
  retrying = false,
}: {
  title: string;
  error: unknown;
  retry: () => void;
  retrying?: boolean;
}) {
  const { t } = useLocale();
  if (getErrorCode(error) === "INSUFFICIENT_CREDITS")
    return (
      <div className="o-msg" role="alert">
        <span className="o-ic o-warn">
          <WarningIcon aria-hidden />
        </span>
        <h3>{t("ai_visibility.details.out_of_credits")}</h3>
        <div className="o-actions">
          <GetCreditsButton />
        </div>
      </div>
    );
  return (
    <div className="o-msg" role="alert">
      <span className="o-ic o-bad">
        <WarningIcon aria-hidden />
      </span>
      <h3>{title}</h3>
      <p>
        {getStandardErrorMessage(
          error,
          t("ai_visibility.details.could_not_load_ai_try_again"),
        )}
      </p>
      <div className="o-actions">
        <button
          type="button"
          className="o-btn o-btn-secondary o-sm"
          disabled={retrying}
          onClick={retry}
        >
          {retrying ? (
            <OpticSpinner size="xs" />
          ) : (
            <ArrowClockwiseIcon aria-hidden />
          )}
          {t("ui.error_boundary.try_again")}
        </button>
      </div>
    </div>
  );
}

/** A small waiting line, for a dialog or a section that loads on its own. */
export function AiLoading({ label }: { label?: string }) {
  const { t } = useLocale();
  return (
    <div className="o-load-line av-loading" role="status">
      <OpticSpinner />
      <span>{label ?? t("ui.details.loading")}</span>
    </div>
  );
}

function intlLocale() {
  return getCurrentLocale() === "de" ? "de-DE" : "en-US";
}

/** "Nov 29, 9:22 AM", with the year when it isn't this year. */
export function aiDate(value: string | null) {
  if (!value) return "–";
  const date = new Date(value);
  const locale = getCurrentLocale();
  if (Number.isNaN(date.getTime())) {
    return getTranslation("brand_lookup.results.unavailable", locale);
  }
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat(intlLocale(), {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/** "Nov 29" */
export function aiDay(value: string | number) {
  return new Intl.DateTimeFormat(intlLocale(), {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function aiMoney(value: number) {
  return new Intl.NumberFormat(intlLocale(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: value > 0 && value < 1 ? 4 : 2,
  }).format(value);
}

type TranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export function localizedNoAnswerLabel(engine: AiEngine, t: TranslateFn) {
  return engine === "google_ai_overview"
    ? t("ai_visibility.details.no_overview")
    : t("ai_visibility.details.no_answer");
}

export function localizedObservationStatusLabel(
  status: AiObservationStatus,
  t: TranslateFn,
) {
  switch (status) {
    case "pending":
      return t("ai_visibility.details.observation_pending");
    case "completed":
      return t("ai_visibility.details.observation_completed");
    case "failed":
      return t("ai_visibility.details.observation_failed");
  }
}

export function localizedScheduleLabel(
  interval: AiScheduleInterval | "manual",
  t: TranslateFn,
) {
  switch (interval) {
    case "daily":
      return t("ai_visibility.details.schedule_daily");
    case "weekly":
      return t("ai_visibility.details.schedule_weekly");
    case "monthly":
      return t("ai_visibility.details.schedule_monthly");
    case "manual":
      return t("ai_visibility.details.schedule_manual");
  }
}

export function localizedScheduleIntervalLower(
  interval: AiScheduleInterval | "manual",
  t: TranslateFn,
) {
  switch (interval) {
    case "daily":
      return t("ai_visibility.details.interval_daily_lower");
    case "weekly":
      return t("ai_visibility.details.interval_weekly_lower");
    case "monthly":
      return t("ai_visibility.details.interval_monthly_lower");
    case "manual":
      return t("ai_visibility.details.interval_manual_lower");
  }
}

export function localizedLiveRunDuration(answers: number, t: TranslateFn) {
  const raw = aiLiveRunDuration(answers);
  if (raw === "a few minutes") {
    return t("ai_visibility.details.duration_few_minutes");
  }
  const minMatch = /^about (\d+) minutes$/.exec(raw);
  if (minMatch?.[1]) {
    return t("ai_visibility.details.duration_minutes", { count: minMatch[1] });
  }
  const hrMatch = /^about (\d+) hours$/.exec(raw);
  if (hrMatch?.[1]) {
    return t("ai_visibility.details.duration_hours", { count: hrMatch[1] });
  }
  return raw;
}
