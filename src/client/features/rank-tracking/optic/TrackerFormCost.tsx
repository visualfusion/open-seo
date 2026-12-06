import { CountryFlag } from "@/client/components/CountryFlag";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { Spinner } from "@/client/components/optic";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { Checkbox } from "@/client/components/optic";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import {
  isSupportedLocationCode,
  LOCATION_OPTIONS,
  SERP_LANGUAGE_OPTIONS,
} from "@/shared/keyword-locations";
import { estimateRankCheckCredits } from "@/shared/rank-tracking";
import { useLocale } from "@/client/lib/i18n";
import type { ProjectMarket } from "@/client/features/projects/types";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import { localScheduleTimeFrom, randomScheduleDate } from "../scheduleTime";
import { marketLabel } from "./positions";
import { FieldRow, type FormValues } from "./TrackerFormFields";

function formatUsd(amount: number) {
  return amount < 0.01 ? amount.toFixed(4) : amount.toFixed(2);
}

export function buildTrackerFormDefaults({
  existingConfig,
  sourceConfig,
  initialMarket,
}: {
  existingConfig?: RankTrackingConfig | null;
  sourceConfig: RankTrackingConfig | null;
  initialMarket: ProjectMarket;
}): FormValues {
  const isAddLocation = !existingConfig && !!sourceConfig;
  const sourceLocationCode =
    sourceConfig && isSupportedLocationCode(sourceConfig.locationCode)
      ? sourceConfig.locationCode
      : 2840;
  return {
    domain: existingConfig?.domain ?? sourceConfig?.domain ?? "",
    locationCode:
      existingConfig?.locationCode ??
      (isAddLocation ? sourceLocationCode : initialMarket.locationCode),
    languageCode:
      existingConfig?.languageCode ??
      sourceConfig?.languageCode ??
      initialMarket.languageCode,
    targetingMode: isAddLocation
      ? "local"
      : existingConfig?.locationName
        ? "local"
        : "national",
    locationName: existingConfig?.locationName ?? undefined,
    devices: existingConfig?.devices ?? sourceConfig?.devices ?? "mobile",
    schedule:
      existingConfig?.scheduleInterval ??
      sourceConfig?.scheduleInterval ??
      "weekly",
    // Shown and edited in the browser's timezone; the server converts it to UTC.
    scheduleTime: localScheduleTimeFrom(
      existingConfig?.nextCheckAt
        ? parseDbTimestamp(existingConfig.nextCheckAt)
        : randomScheduleDate(),
    ),
    serpDepth: existingConfig?.serpDepth ?? sourceConfig?.serpDepth ?? 40,
  };
}

export function LockedMarketRow({
  config,
  onAddLocation,
}: {
  config: RankTrackingConfig;
  onAddLocation?: () => void;
}) {
  const { t } = useLocale();
  const country =
    LOCATION_OPTIONS.find((option) => option.code === config.locationCode)
      ?.label ?? String(config.locationCode);
  const language =
    SERP_LANGUAGE_OPTIONS.find((option) => option.code === config.languageCode)
      ?.label ?? config.languageCode;
  const searchArea = config.locationName
    ? marketLabel(config)
    : t("ranks.details.whole_country");

  return (
    <FieldRow
      label={t("ranks.details.location_and_language")}
      hint={
        onAddLocation ? (
          <>
            {t("ranks.details.add_new_location_prefix")}
            <button type="button" className="rt-link" onClick={onAddLocation}>
              {t("ranks.details.add_new_location_link")}
            </button>
            {t("ranks.details.add_new_location_suffix")}
          </>
        ) : undefined
      }
    >
      <dl className="rt-cost rt-locked-market">
        <div>
          <dt>{t("ranks.modals.country_label")}</dt>
          <dd className="rt-locked-country">
            <CountryFlag
              locationCode={config.locationCode}
              className="o-flag"
            />
            {country}
          </dd>
        </div>
        <div>
          <dt>{t("ranks.modals.language_label")}</dt>
          <dd>{language}</dd>
        </div>
        <div>
          <dt>{t("ranks.details.where_to_search_from")}</dt>
          <dd title={config.locationName ?? undefined}>{searchArea}</dd>
        </div>
      </dl>
    </FieldRow>
  );
}

export function CopyKeywordsRow({
  sourceConfig,
  keywordCount,
  checked,
  onChange,
}: {
  sourceConfig: RankTrackingConfig;
  keywordCount: number;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { t } = useLocale();
  const label = t(
    keywordCount === 1
      ? "ranks.details.copy_keywords_one"
      : "ranks.details.copy_keywords_many",
    { count: keywordCount, market: marketLabel(sourceConfig) },
  );
  return (
    <div className="rt-check-row" onClick={() => onChange(!checked)}>
      <Checkbox label={label} checked={checked} onChange={onChange} />
      <span>
        <b>{label}</b>
        <small>{t("ranks.details.copy_keywords_desc")}</small>
      </span>
    </div>
  );
}

export function CostEstimate({
  devices,
  serpDepth,
  schedule,
  keywordCount,
}: Pick<FormValues, "devices" | "serpDepth" | "schedule"> & {
  keywordCount?: number;
}) {
  const { t } = useLocale();
  const { costUsd: perKeyword } = estimateRankCheckCredits(
    ["plain keyword"],
    devices,
    serpDepth,
  );
  const checksPerMonth =
    schedule === "daily" ? 30 : schedule === "weekly" ? 4 : 1;
  const copiedCost =
    keywordCount && keywordCount > 0
      ? estimateRankCheckCredits(
          Array<string>(keywordCount).fill("plain keyword"),
          devices,
          serpDepth,
        ).costUsd
      : null;
  return (
    <dl className="rt-cost rt-cost-form">
      {copiedCost !== null && keywordCount ? (
        <div>
          <dt>
            {t(
              keywordCount === 1
                ? "ranks.details.n_keywords_each_check_one"
                : "ranks.details.n_keywords_each_check_many",
              { count: keywordCount },
            )}
          </dt>
          <dd>
            {t("ranks.details.up_to_amount", { cost: formatUsd(copiedCost) })}
          </dd>
        </div>
      ) : (
        <div>
          <dt>{t("ranks.details.each_keyword_each_check")}</dt>
          <dd>
            {t("ranks.details.up_to_amount", { cost: perKeyword.toFixed(4) })}
          </dd>
        </div>
      )}
      {schedule !== "manual" ? (
        <div>
          <dt>
            {copiedCost !== null && keywordCount
              ? t(
                  keywordCount === 1
                    ? "ranks.details.n_keywords_a_month_one"
                    : "ranks.details.n_keywords_a_month_many",
                  { count: keywordCount },
                )
              : t("ranks.details.fifty_keywords_a_month")}
          </dt>
          <dd>
            {t("ranks.details.up_to_amount", {
              cost: formatUsd((copiedCost ?? perKeyword * 50) * checksPerMonth),
            })}
          </dd>
        </div>
      ) : null}
      <p>{t("ranks.details.check_duration_copy")}</p>
    </dl>
  );
}

export function TrackerProjectWaitDialog({
  isPending,
  isFetching,
  error,
  onRetry,
  onClose,
}: {
  isPending: boolean;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="o-area-rank-tracking rt-dialog gap-0 p-6 sm:max-w-lg">
        <DialogTitle className="o-sr">{t("ranks.add_domain")}</DialogTitle>
        <div className="rt-form-wait">
          {isPending ? (
            <Spinner label={t("ranks.details.loading_project")} />
          ) : (
            <>
              <p>
                {getStandardErrorMessage(
                  error,
                  t("ranks.modals.failed_load_project"),
                )}
              </p>
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                disabled={isFetching}
                onClick={onRetry}
              >
                {t("ui.error_boundary.try_again")}
              </button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
