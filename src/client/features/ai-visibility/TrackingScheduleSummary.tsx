import { CalendarDotsIcon, PauseIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import type { AiTracker } from "@/shared/ai-visibility";
import { aiDate, localizedScheduleLabel } from "./shared";

/** The schedule section of Tracking settings. Changes go through a cost review. */
export function TrackingScheduleSummary({
  tracker,
  canSchedule,
  pausePending,
  onSchedule,
  onPause,
}: {
  tracker: AiTracker;
  canSchedule: boolean;
  pausePending: boolean;
  onSchedule: () => void;
  onPause: () => void;
}) {
  const { t } = useLocale();
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">
        {t("ai_visibility.schedule_title")}
      </h3>
      {tracker.enabled ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--o-r-ctl) bg-(--o-fill) px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--o-line)]">
          <p className="text-sm">
            {localizedScheduleLabel(tracker.scheduleInterval, t)}
            <span className="text-(--o-ink-2)">
              {" "}
              ·{" "}
              {t("ai_visibility.next_run", {
                date: aiDate(tracker.nextCheckAt),
              })}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm"
              disabled={pausePending}
              onClick={onPause}
            >
              <PauseIcon aria-hidden />
              {t("ai_visibility.pause")}
            </button>
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={!canSchedule}
              onClick={onSchedule}
            >
              <CalendarDotsIcon aria-hidden />
              {t("ai_visibility.change_schedule")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-(--o-r-ctl) bg-(--o-fill) px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--o-line)]">
          <p className="text-sm text-(--o-ink-2)">
            {t("ai_visibility.details.not_scheduled_desc")}
          </p>
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            disabled={!canSchedule}
            onClick={onSchedule}
          >
            <CalendarDotsIcon aria-hidden />
            {t("ai_visibility.schedule_tracking")}
          </button>
        </div>
      )}
    </section>
  );
}
