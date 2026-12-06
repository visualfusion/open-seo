import { Btn } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { aiMarketLabel, type AiCostEstimate } from "@/shared/ai-visibility";
import { EngineLabel } from "./EngineLabel";
import type { AiTrackerPatch } from "@/types/schemas/ai-visibility";
import {
  AiQueryError,
  aiMoney,
  localizedScheduleIntervalLower,
} from "./shared";

export type TrackerSetupReviewData = {
  patch: AiTrackerPatch;
  estimate: AiCostEstimate;
};

export function TrackerSetupReview({
  review,
  enabled,
  creating,
  pending,
  error,
  canSchedule,
  scheduling,
  onBack,
  onSave,
  onSaveAndSchedule,
}: {
  review: TrackerSetupReviewData;
  enabled: boolean;
  /** No tracker yet; saving creates one on the weekly schedule. */
  creating: boolean;
  pending: boolean;
  error: unknown;
  canSchedule: boolean;
  scheduling: boolean;
  onBack: () => void;
  onSave: () => void;
  onSaveAndSchedule: () => void;
}) {
  const { t } = useLocale();
  const paused = !enabled && !creating;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-(--o-ink-2)">
        {t("ai_visibility.details.review_your_changes_before_saving")}{" "}
        {enabled
          ? t(
              "ai_visibility.details.these_settings_apply_to_your_enabled_schedule",
            )
          : creating
            ? t("ai_visibility.details.tracking_runs_weekly_the_week_from")
            : t("ai_visibility.details.track_weekly_to_collect_week_a")}
      </p>
      <dl className="av-review-box grid grid-cols-2 gap-4">
        {review.patch.engines && (
          <div>
            <dt className="text-(--o-ink-2)">
              {t("ai_visibility.col_engines")}
            </dt>
            <dd className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              {review.patch.engines?.map((engine) => (
                <EngineLabel key={engine} engine={engine} />
              ))}
            </dd>
          </div>
        )}
        {review.patch.prompts !== undefined && (
          <div>
            <dt className="text-(--o-ink-2)">
              {t("ai_visibility.details.new_prompts")}
            </dt>
            <dd className="mt-1">{review.patch.prompts?.length ?? 0}</dd>
          </div>
        )}
        {review.patch.prompts?.[0]?.topic && (
          <div>
            <dt className="text-(--o-ink-2)">
              {t("ui.ai_visibility_ext.tracker_editor.topic_label")}
            </dt>
            <dd className="mt-1">{review.patch.prompts[0].topic}</dd>
          </div>
        )}
        {review.patch.locationCode && review.patch.languageCode && (
          <div>
            <dt className="text-(--o-ink-2)">
              {t("ai_visibility.details.market")}
            </dt>
            <dd className="mt-1">
              {aiMarketLabel({
                locationCode: review.patch.locationCode,
                languageCode: review.patch.languageCode,
              })}
            </dd>
          </div>
        )}
      </dl>
      {!!review.patch.prompts?.length && (
        <div
          className="av-review-box max-h-56 space-y-2 overflow-y-auto"
          data-ph-mask
        >
          <h3 className="font-semibold">
            {t("ai_visibility.details.prompts_to_add")}
          </h3>
          {review.patch.prompts.map((prompt) => (
            <p key={prompt.text} className="whitespace-pre-wrap">
              {prompt.text}
            </p>
          ))}
        </div>
      )}
      <div className="av-review-box space-y-1">
        <p>
          {t("ai_visibility.details.each_run_collects")}{" "}
          <strong>{review.estimate.observations}</strong>{" "}
          {review.estimate.observations === 1
            ? t("ai_visibility.details.answer_word")
            : t("ai_visibility.details.answers_word")}{" "}
          {t("ai_visibility.details.for")}{" "}
          <strong>{aiMoney(review.estimate.costUsd)}</strong>
        </p>
        <p>
          <strong>{aiMoney(review.estimate.monthlyCostUsd)}</strong>{" "}
          {t("ai_visibility.details.estimated_per_month_if_it_runs")}{" "}
          {localizedScheduleIntervalLower(review.estimate.scheduleInterval, t)}.
        </p>
      </div>
      {!!error && <AiQueryError error={error} />}
      <div className="o-dialog-actions flex-wrap">
        <Btn variant="quiet" disabled={pending} onClick={onBack}>
          {t("ai_visibility.details.back_to_editing")}
        </Btn>
        <Btn
          variant={paused ? "secondary" : "primary"}
          disabled={pending}
          pending={pending && !scheduling}
          onClick={onSave}
        >
          {enabled
            ? t("ai_visibility.details.save_reviewed_changes")
            : creating
              ? t("ai_visibility.details.save_and_track_weekly")
              : t("ai_visibility.details.save_as_paused")}
        </Btn>
        {paused && (
          <Btn
            variant="primary"
            disabled={
              pending || !canSchedule || review.estimate.observations === 0
            }
            pending={pending && scheduling}
            onClick={onSaveAndSchedule}
          >
            {t("ai_visibility.details.save_and_track_weekly")}
          </Btn>
        )}
      </div>
    </div>
  );
}
