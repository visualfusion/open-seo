import { SERP_LANGUAGE_OPTIONS } from "@/shared/keyword-locations";
import { pagesToDepth } from "@/shared/rank-tracking";
import { domainField } from "@/types/schemas/domain";
import { useId, type ReactNode } from "react";
import { GlobeIcon, XIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import { SerpLocationChip } from "@/client/components/SerpLocationCombobox";
import { usePrewarmSerpLocations } from "@/client/components/usePrewarmSerpLocations";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import {
  browserTimeZoneLabel,
  describeSchedule,
  WEEKDAYS,
  type LocalScheduleTime,
} from "../scheduleTime";
import { type SaveConfigInput } from "../useSaveConfigMutations";

export const LANGUAGE_ITEMS = SERP_LANGUAGE_OPTIONS.map((language) => ({
  value: language.code,
  label: language.label,
}));

export function useDepthItems() {
  const { t } = useLocale();
  return Array.from({ length: 10 }, (_, i) => i + 1).map((pages) => ({
    value: pagesToDepth(pages),
    label:
      pages === 1
        ? t("ranks.details.depth_option_one")
        : t("ranks.details.depth_option_many", {
            results: pages * 10,
            pages,
          }),
  }));
}

export function validate(
  values: FormValues,
  t: (key: string) => string = getTranslation,
) {
  const fields: Partial<Record<keyof FormValues, string>> = {};
  if (!values.domain.trim()) {
    fields.domain = t("ranks.modals.domain_required");
  } else if (!domainField.safeParse(values.domain).success) {
    fields.domain = t("ranks.modals.domain_invalid");
  }
  if (values.targetingMode === "local" && !values.locationName) {
    fields.locationName = t("ranks.details.city_or_region_required");
  }
  return Object.keys(fields).length > 0 ? { fields } : undefined;
}

export type FormValues = Omit<SaveConfigInput, "scheduleTime"> & {
  scheduleTime: LocalScheduleTime;
};

type Schedule = RankTrackingConfig["scheduleInterval"];

const WEEKDAY_ITEMS = WEEKDAYS.map((day, index) => ({
  value: index,
  label: day,
}));

export function FieldRow({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="rt-field" data-invalid={error ? "" : undefined}>
      {htmlFor ? (
        <label className="rt-label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className="rt-label">{label}</span>
      )}
      {children}
      {error ? (
        <p
          className="rt-hint"
          data-tone="bad"
          role="alert"
          id={htmlFor ? `${htmlFor}-hint` : undefined}
        >
          {error}
        </p>
      ) : hint ? (
        <p className="rt-hint" id={htmlFor ? `${htmlFor}-hint` : undefined}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TargetingField({
  mode,
  onMode,
  locationName,
  onLocationName,
  countryCode,
  error,
}: {
  mode: "national" | "local";
  onMode: (mode: "national" | "local") => void;
  locationName: string | undefined;
  onLocationName: (locationName: string | undefined) => void;
  countryCode: string;
  error?: string;
}) {
  const { t } = useLocale();
  // Warm the city list the moment local targeting is in play.
  usePrewarmSerpLocations(countryCode, mode === "local");
  return (
    <FieldRow
      label={t("ranks.details.where_to_search_from")}
      error={error}
      hint={
        mode === "local"
          ? undefined
          : t("ranks.details.targeting_national_hint")
      }
    >
      <div className="rt-targeting">
        <Seg
          label={t("ranks.details.where_to_search_from")}
          value={mode}
          onChange={onMode}
          options={[
            { value: "national", label: t("ranks.details.whole_country") },
            { value: "local", label: t("ranks.details.a_city_or_region") },
          ]}
        />
        {mode === "local" ? (
          <div className="rt-city" data-set={locationName ? "" : undefined}>
            <SerpLocationChip
              value={locationName}
              onChange={onLocationName}
              countryCode={countryCode}
              label={t("ranks.details.city_or_region")}
              trigger={
                <button
                  type="button"
                  className="rt-select-btn"
                  aria-invalid={error ? true : undefined}
                />
              }
              renderClear={({ onClick, label }) => (
                <button
                  type="button"
                  className="rt-field-clear"
                  aria-label={label}
                  onClick={onClick}
                >
                  <XIcon aria-hidden />
                </button>
              )}
            />
          </div>
        ) : null}
      </div>
    </FieldRow>
  );
}

const SCHEDULE_KEYS: { value: Schedule; labelKey: string }[] = [
  { value: "daily", labelKey: "ranks.schedule.daily" },
  { value: "weekly", labelKey: "ranks.schedule.weekly" },
  { value: "monthly", labelKey: "ranks.details.schedule_monthly_short" },
  { value: "manual", labelKey: "ranks.details.schedule_by_hand" },
];

export function ScheduleRow({
  schedule,
  onSchedule,
  time,
  onTime,
  showTime,
  onShowTime,
}: {
  schedule: Schedule;
  onSchedule: (schedule: Schedule) => void;
  time: LocalScheduleTime;
  onTime: (time: LocalScheduleTime) => void;
  showTime: boolean;
  onShowTime: () => void;
}) {
  const { locale, t } = useLocale();
  const id = useId();
  const schedules = SCHEDULE_KEYS.map((item) => ({
    value: item.value,
    label: t(item.labelKey),
  }));
  const weekdayItems = WEEKDAY_ITEMS.map((item) => ({
    ...item,
    label: new Date(2026, 10, 1 + item.value).toLocaleDateString(locale, {
      weekday: "long",
    }),
  }));
  return (
    <div className="rt-field">
      <span className="rt-label">{t("ranks.schedule.label")}</span>
      <Seg
        block
        label={t("ranks.schedule.label")}
        value={schedule}
        onChange={onSchedule}
        options={schedules}
      />
      {schedule === "manual" ? (
        <p className="rt-hint">{t("ranks.details.schedule_manual_hint")}</p>
      ) : (
        <>
          <p className="rt-hint">
            {describeSchedule(schedule, time)}
            {showTime ? null : (
              <>
                {" · "}
                <button type="button" className="rt-link" onClick={onShowTime}>
                  {t("ranks.details.change_time")}
                </button>
              </>
            )}
          </p>
          {showTime ? (
            <div className="rt-time">
              {schedule === "weekly" ? (
                <Select
                  items={weekdayItems}
                  value={time.weekday}
                  onValueChange={(weekday) => {
                    if (weekday !== null) onTime({ ...time, weekday });
                  }}
                >
                  <SelectTrigger
                    aria-label={t("ranks.schedule.day_of_week")}
                    className="rt-select"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {weekdayItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <span className="o-field rt-time-field">
                <input
                  id={`${id}-time`}
                  type="time"
                  aria-label={t("ranks.schedule.time_of_day")}
                  value={`${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`}
                  onChange={(event) => {
                    const [hour, minute] = event.target.value
                      .split(":")
                      .map(Number);
                    // Clearing the field yields "", which has no time to keep.
                    if (Number.isNaN(hour) || Number.isNaN(minute)) return;
                    onTime({ ...time, hour, minute });
                  }}
                />
              </span>
              <span className="rt-time-zone">{browserTimeZoneLabel()}</span>
            </div>
          ) : null}
          {schedule === "daily" ? (
            <p className="rt-hint" data-tone="warn">
              {t("ranks.details.daily_7x_hint")}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

export function DomainInputRow({
  id,
  value,
  error,
  autoFocus,
  onChange,
  onBlur,
}: {
  id: string;
  value: string;
  error: string | null;
  autoFocus: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  const { t } = useLocale();
  return (
    <FieldRow
      label={t("ranks.details.domain_label")}
      htmlFor={id}
      error={error}
      hint={t("ranks.details.subdomains_hint")}
    >
      <span className="o-field" data-invalid={error ? "" : undefined}>
        <GlobeIcon aria-hidden />
        <input
          id={id}
          name="domain"
          value={value}
          placeholder={t("ranks.modals.domain_placeholder")}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint`}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        />
      </span>
    </FieldRow>
  );
}

/** A labelled glass select, full width, with an optional hint. */
export function SelectRow<T extends string | number>({
  label,
  id,
  items,
  value,
  onChange,
  hint,
}: {
  label: string;
  id: string;
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  hint?: string;
}) {
  return (
    <FieldRow label={label} htmlFor={id} hint={hint}>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger id={id} className="rt-select">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldRow>
  );
}
