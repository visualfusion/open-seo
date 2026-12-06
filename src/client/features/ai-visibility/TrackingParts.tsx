import { WarningIcon, PlayIcon } from "@phosphor-icons/react";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { JobMeter, PageFrame, PageHead } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import {
  AI_ENGINE_LABELS,
  type AiRun,
  type AiTrackerState,
} from "@/shared/ai-visibility";
import { brandShares } from "./CompetitorsView";
import { pct } from "./marks";
import type { ShareOfVoice } from "./TrackingOverview";
import {
  AiQueryError,
  aiDate,
  isRunPending,
  localizedLiveRunDuration,
  localizedScheduleLabel,
} from "./shared";

export const DESCRIPTION_KEY = "ai_visibility.details.tracking_description";

/** "ChatGPT and Gemini", "ChatGPT, Gemini and Perplexity". */
export function engineList(
  state: AiTrackerState,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const names = state.engines.map((engine) => AI_ENGINE_LABELS[engine]);
  return names.length > 1
    ? t("ai_visibility.details.engine_list_and", {
        list: names.slice(0, -1).join(", "),
        last: names.at(-1) ?? "",
      })
    : (names[0] ?? t("ai_visibility.details.ai_models_fallback"));
}

export function shareOfVoice(
  rows: Parameters<typeof brandShares>[0] | undefined,
  state: AiTrackerState,
): ShareOfVoice | null {
  if (!rows?.length) return null;
  const { summaries, total } = brandShares(rows, state.engines);
  const index = summaries.findIndex((brand) => brand.own);
  const own = summaries[index];
  if (!own || !total) return null;
  return {
    share: pct(own.mentions, total) ?? 0,
    rank: index + 1,
    brands: summaries.length,
  };
}

/**
 * "Run now", or while a run collects, its progress in the button's place: the
 * run's one progress sign.
 */
export function RunNowAction({
  run,
  disabled,
  onRun,
}: {
  run: AiRun | null;
  disabled: boolean;
  onRun: () => void;
}) {
  const { t } = useLocale();
  if (run && isRunPending(run))
    return (
      <JobMeter
        label={t("ai_visibility.details.collecting_answers")}
        done={run.completed + run.failed}
        total={run.expected}
        unit={t("ai_visibility.details.answers_word")}
      />
    );
  return (
    <button
      type="button"
      className="o-btn o-btn-primary"
      disabled={disabled}
      onClick={onRun}
    >
      <PlayIcon aria-hidden />
      {t("ai_visibility.run_now")}
    </button>
  );
}

/** Under the title: the schedule and the last update, or a run's progress. */
export function StatusLine({
  run,
  tracker,
}: {
  run: AiRun | null;
  tracker: AiTrackerState["tracker"];
}) {
  const { t } = useLocale();
  // While a run collects, the head's meter shows its progress; this line
  // only says when the answers should be in.
  if (run && isRunPending(run)) {
    const left = Math.max(run.expected - run.completed - run.failed, 1);
    return (
      <span className="av-status" role="status">
        <span>{t("ai_visibility.details.collecting_answers")}</span>
        {run.trigger === "manual" ? (
          <>
            <Sep />
            <span className="av-status-dim">
              {t("ai_visibility.details.ready_in", {
                duration: localizedLiveRunDuration(left, t),
              })}
            </span>
          </>
        ) : null}
      </span>
    );
  }
  return (
    <span className="av-status">
      <span
        className="av-sched"
        data-on={tracker?.enabled ? "" : undefined}
        aria-hidden
      />
      <span>
        {tracker?.enabled
          ? t("ai_visibility.tracking_active", {
              interval: localizedScheduleLabel(tracker.scheduleInterval, t),
            })
          : t("ai_visibility.details.not_scheduled")}
      </span>
      {tracker?.enabled ? (
        <>
          <Sep />
          <span className="av-status-dim">
            {t("ai_visibility.next_run", {
              date: aiDate(tracker.nextCheckAt),
            })}
          </span>
        </>
      ) : null}
      {run ? (
        <>
          <Sep />
          <span className="av-status-dim">
            {t("ai_visibility.details.updated_value", {
              v1: aiDate(run.completedAt ?? run.createdAt),
            })}
          </span>
        </>
      ) : null}
      {run?.status === "failed" || run?.status === "partial" ? (
        <>
          <Sep />
          <span className="av-status-warn">
            {run.status === "failed"
              ? t("ai_visibility.details.last_run_failed")
              : run.failed === 1
                ? t("ai_visibility.details.answers_failed_one")
                : t("ai_visibility.details.answers_failed_many", {
                    count: run.failed,
                  })}
          </span>
        </>
      ) : null}
    </span>
  );
}

function Sep() {
  return (
    <span className="av-sep" aria-hidden>
      ·
    </span>
  );
}

export function TrackingSkeleton() {
  const { t } = useLocale();
  return (
    <PageFrame
      head={
        <PageHead
          title={t("ai_visibility.title")}
          description={t(DESCRIPTION_KEY)}
        />
      }
    >
      <section
        className="o-panel o-thick o-cast o-overview av-overview"
        aria-busy
      >
        <div className="o-ov-main">
          <div className="o-ov-top">
            <div className="o-ov-head">
              <span className="o-ghost" style={{ width: 160, height: 14 }} />
            </div>
            <div className="o-metrics">
              {[64, 56, 72, 60].map((width, index) => (
                <div key={index} className="o-metric">
                  <span className="o-ghost" style={{ width: 84, height: 6 }} />
                  <span
                    className="o-ghost"
                    style={{ width, height: 14, marginTop: 14 }}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="o-trend-wrap">
            <div className="o-sub-head">
              <span className="o-ghost" style={{ width: 140 }} />
            </div>
            <div className="av-chart av-chart-wait">
              <span className="o-ghost" />
            </div>
          </div>
        </div>
        <div className="av-models" />
      </section>
      <section className="o-panel o-thick o-cast" aria-hidden>
        <header className="o-res-head">
          <span className="o-ghost" style={{ width: 260, height: 14 }} />
        </header>
        <div className="o-tbl o-skeleton">
          {[62, 48, 70, 40, 56, 66].map((width, index) => (
            <div key={index} className="o-row">
              <span className="o-cell">
                <span className="o-ghost" style={{ width: `${width}%` }} />
              </span>
            </div>
          ))}
        </div>
      </section>
    </PageFrame>
  );
}

/** Under the overview's numbers: a failed progress read, a skipped run. */
export function RunNotices({
  error,
  skipReason,
}: {
  error: unknown;
  /** Why the last scheduled run was skipped; stale while a run collects. */
  skipReason: string | null;
}) {
  const { t } = useLocale();
  return (
    <>
      {error ? (
        <div className="av-gap-top">
          <AiQueryError error={error} />
        </div>
      ) : null}
      {skipReason ? (
        <p className="o-notice av-notice" role="status">
          <WarningIcon aria-hidden />
          <span>
            {skipReason === "INSUFFICIENT_CREDITS"
              ? t("ai_visibility.details.skipped_out_of_credits")
              : t("ai_visibility.details.skipped_reason", {
                  reason: skipReason,
                })}
          </span>
          {skipReason === "INSUFFICIENT_CREDITS" ? <GetCreditsButton /> : null}
        </p>
      ) : null}
    </>
  );
}
