import { useId, useState } from "react";
import { InfoIcon } from "@phosphor-icons/react";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/client/components/ui/field";
import { Input } from "@/client/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import { useLocale } from "@/client/lib/i18n";
import {
  WEEKDAYS,
  browserTimeZoneLabel,
  describeSchedule,
  type LocalScheduleTime,
} from "./scheduleTime";

type Schedule = RankTrackingConfig["scheduleInterval"];

const WEEKDAY_ITEMS = WEEKDAYS.map((day, index) => ({
  value: index,
  label: day,
}));

type Props = {
  schedule: Schedule;
  onScheduleChange: (schedule: Schedule) => void;
  scheduleTime: LocalScheduleTime;
  onScheduleTimeChange: (scheduleTime: LocalScheduleTime) => void;
  /** AI visibility pauses tracking instead of offering a manual schedule. */
  allowManual?: boolean;
  allowedIntervals?: readonly Schedule[];
};

export function ScheduleField({
  schedule,
  onScheduleChange,
  scheduleTime,
  onScheduleTimeChange,
  allowManual = true,
  allowedIntervals,
}: Props) {
  const { t, locale } = useLocale();
  const id = useId();
  const scheduleItems: { value: Schedule; label: string }[] = [
    { value: "daily", label: t("ranks.schedule.daily") },
    { value: "weekly", label: t("ranks.schedule.weekly") },
    { value: "monthly", label: t("ranks.schedule.monthly") },
    { value: "manual", label: t("ranks.schedule.manual") },
  ];
  const weekdayItems = WEEKDAY_ITEMS.map((item) => ({
    ...item,
    label: new Date(2026, 10, 1 + item.value).toLocaleDateString(locale, {
      weekday: "long",
    }),
  }));
  const items = scheduleItems.filter(
    ({ value }) =>
      (allowManual || value !== "manual") &&
      (!allowedIntervals || allowedIntervals.includes(value)),
  );
  const [showScheduleTime, setShowScheduleTime] = useState(false);

  return (
    <Field>
      <FieldLabel htmlFor={id}>{t("ranks.schedule.label")}</FieldLabel>
      <Select
        items={items}
        value={schedule}
        onValueChange={(value) => {
          if (value) onScheduleChange(value);
        }}
      >
        <SelectTrigger id={id} className="w-full">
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
      {schedule !== "manual" && (
        <FieldDescription>
          {describeSchedule(schedule, scheduleTime)}
          {!showScheduleTime && (
            <>
              {" "}
              &middot;{" "}
              <button
                type="button"
                className="o-ws-link"
                onClick={() => setShowScheduleTime(true)}
              >
                {t("ranks.schedule.change")}
              </button>
            </>
          )}
        </FieldDescription>
      )}
      {schedule !== "manual" && showScheduleTime && (
        <>
          <div className="flex gap-2">
            {schedule === "weekly" && (
              <Select
                items={weekdayItems}
                value={scheduleTime.weekday}
                onValueChange={(weekday) => {
                  if (weekday !== null) {
                    onScheduleTimeChange({ ...scheduleTime, weekday });
                  }
                }}
              >
                <SelectTrigger aria-label={t("ranks.schedule.day_of_week")}>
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
            )}
            <Input
              type="time"
              className="w-auto"
              aria-label={t("ranks.schedule.time_of_day")}
              value={`${String(scheduleTime.hour).padStart(2, "0")}:${String(scheduleTime.minute).padStart(2, "0")}`}
              onChange={(e) => {
                const [hour, minute] = e.target.value.split(":").map(Number);
                // Clearing the field yields "", which has no time to keep.
                if (Number.isNaN(hour) || Number.isNaN(minute)) return;
                onScheduleTimeChange({ ...scheduleTime, hour, minute });
              }}
            />
          </div>
          <FieldDescription>
            {t("ranks.schedule.local_timezone", {
              tz: browserTimeZoneLabel(),
            })}
          </FieldDescription>
        </>
      )}
      {schedule === "daily" && (
        <p className="flex items-start gap-1.5 text-xs text-warning">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
          {t("ranks.schedule.daily_warning")}
        </p>
      )}
    </Field>
  );
}
