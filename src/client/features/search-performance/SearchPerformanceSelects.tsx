import { useMemo } from "react";
import {
  SEARCH_PERFORMANCE_RANGES,
  type SearchPerformanceDateRange,
} from "@/types/schemas/search-performance";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import { useLocale } from "@/client/lib/i18n";

export const DATE_RANGE_LABELS: Record<SearchPerformanceDateRange, string> = {
  last_7_days: "Letzte 7 Tage",
  last_28_days: "Letzte 28 Tage",
  last_3_months: "Letzte 3 Monate",
};
const RANGE_OPTIONS = SEARCH_PERFORMANCE_RANGES.map((value) => ({
  value,
  label: DATE_RANGE_LABELS[value],
}));

function isDateRange(value: string): value is SearchPerformanceDateRange {
  return SEARCH_PERFORMANCE_RANGES.some((option) => option === value);
}

export function DateRangeSelect({
  value,
  onChange,
  triggerClassName,
}: {
  value: SearchPerformanceDateRange;
  onChange: (value: SearchPerformanceDateRange) => void;
  triggerClassName?: string;
}) {
  const { t } = useLocale();

  const rangeOptions = useMemo(
    () => [
      {
        value: "last_7_days" as const,
        label: t("search_performance.ranges.last_7_days"),
      },
      {
        value: "last_28_days" as const,
        label: t("search_performance.ranges.last_28_days"),
      },
      {
        value: "last_3_months" as const,
        label: t("search_performance.ranges.last_3_months"),
      },
    ],
    [t],
  );

  return (
    <Select
      items={rangeOptions}
      value={value}
      onValueChange={(next) => {
        if (next != null && isDateRange(next)) onChange(next);
      }}
    >
      <SelectTrigger
        size="sm"
        className={triggerClassName}
        aria-label={t("search_performance.aria.date_range")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {rangeOptions.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
