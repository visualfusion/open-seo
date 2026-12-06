import { useState } from "react";
import { FunnelSimpleIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { fmtInt } from "@/client/components/optic";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
  useLocale,
} from "@/client/lib/i18n";
import {
  EMPTY_PERFORMANCE_FILTERS,
  filterPerformanceRows,
  type PerformanceFilters,
  type PerformanceRowData,
} from "@/client/features/audit/results/AuditResultsTableFilterLogic";
import {
  ChoiceGroup,
  NumberRange,
  type FilterChip,
} from "@/client/features/audit/results/filterParts";

function getDeviceChoices(locale: Locale) {
  return [
    {
      value: "all",
      label: getTranslation("audit.details.optic.choice_both", locale),
    },
    { value: "mobile", label: getTranslation("audit.filters.mobile", locale) },
    {
      value: "desktop",
      label: getTranslation("audit.filters.desktop", locale),
    },
  ] as const;
}

function getStatusChoices(locale: Locale) {
  return [
    {
      value: "all",
      label: getTranslation("audit.details.optic.choice_any", locale),
    },
    {
      value: "ok",
      label: getTranslation("audit.details.optic.choice_finished", locale),
    },
    { value: "failed", label: getTranslation("audit.failed", locale) },
  ] as const;
}

function range(min: string, max: string) {
  if (min && max) return `${min}–${max}`;
  return min ? `${min}+` : `≤ ${max}`;
}

export function chipsFor(
  filters: PerformanceFilters,
  set: (patch: Partial<PerformanceFilters>) => void,
  locale: Locale = getCurrentLocale(),
): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.device !== "all")
    chips.push({
      id: "device",
      name: getTranslation("audit.filters.device", locale),
      value: getTranslation(
        filters.device === "mobile"
          ? "audit.filters.mobile"
          : "audit.filters.desktop",
        locale,
      ),
      clear: () => set({ device: "all" }),
    });
  if (filters.status !== "all")
    chips.push({
      id: "status",
      name: getTranslation("audit.details.optic.chip_check", locale),
      value: getTranslation(
        filters.status === "ok"
          ? "audit.details.optic.choice_finished"
          : "audit.failed",
        locale,
      ),
      clear: () => set({ status: "all" }),
    });
  if (filters.minPerf || filters.maxPerf)
    chips.push({
      id: "perf",
      name: getTranslation("lighthouse.details.performance", locale),
      value: range(filters.minPerf, filters.maxPerf),
      clear: () => set({ minPerf: "", maxPerf: "" }),
    });
  if (filters.minSeo || filters.maxSeo)
    chips.push({
      id: "seo",
      name: getTranslation("audit.filters.seo", locale),
      value: range(filters.minSeo, filters.maxSeo),
      clear: () => set({ minSeo: "", maxSeo: "" }),
    });
  if (filters.maxLcpSeconds)
    chips.push({
      id: "lcp",
      name: "LCP",
      value: getTranslation("audit.details.optic.range_up_to_sec", locale, {
        max: filters.maxLcpSeconds,
      }),
      clear: () => set({ maxLcpSeconds: "" }),
    });
  return chips;
}

export function PerformanceFilterSheet({
  rows,
  filters,
  hasChips,
  onApply,
}: {
  rows: PerformanceRowData[];
  filters: PerformanceFilters;
  hasChips: boolean;
  onApply: (filters: PerformanceFilters) => void;
}) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const set = (patch: Partial<PerformanceFilters>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const shown = filterPerformanceRows(rows, draft).length;
  const draftChips = chipsFor(draft, set, locale).length;
  const deviceChoices = getDeviceChoices(locale);
  const statusChoices = getStatusChoices(locale);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(filters);
          // Bring the table up first, so the sheet opens under its button.
          document
            .querySelector(".o-area-audit .o-report")
            ?.scrollIntoView({ block: "start", behavior: "instant" });
        } else onApply(draft);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm"
            data-filter-trigger
          />
        }
      >
        <FunnelSimpleIcon aria-hidden />
        {hasChips
          ? t("audit.details.optic.edit_filters")
          : t("audit.details.optic.filter_btn")}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="o-pop o-area-audit-pop o-sheet gap-0"
      >
        <div className="o-pop-h">
          <b>{t("audit.details.optic.filter_lh_title")}</b>
          <span>{t("audit.details.optic.applies_on_close")}</span>
        </div>
        <div className="o-sheet-body">
          <ChoiceGroup
            title={t("audit.filters.device")}
            choices={deviceChoices}
            value={draft.device}
            onChange={(device) => set({ device })}
          />
          <ChoiceGroup
            title={t("audit.details.optic.chip_check")}
            choices={statusChoices}
            value={draft.status}
            onChange={(status) => set({ status })}
          />
          <NumberRange
            title={t("audit.details.optic.perf_score")}
            min={draft.minPerf}
            max={draft.maxPerf}
            onChange={(minPerf, maxPerf) => set({ minPerf, maxPerf })}
          />
          <NumberRange
            title={t("audit.details.optic.seo_score")}
            min={draft.minSeo}
            max={draft.maxSeo}
            onChange={(minSeo, maxSeo) => set({ minSeo, maxSeo })}
          />
          <div className="o-fgroup">
            <div className="o-fgroup-h">
              <b>{t("audit.details.optic.lcp_title")}</b>
              {draft.maxLcpSeconds ? (
                <button
                  type="button"
                  onClick={() => set({ maxLcpSeconds: "" })}
                >
                  {t("audit.details.optic.clear")}
                </button>
              ) : null}
            </div>
            <label className="o-field o-lcp-field">
              <span className="o-unit">{t("audit.details.optic.at_most")}</span>
              <input
                inputMode="decimal"
                value={draft.maxLcpSeconds}
                placeholder="2.5"
                aria-label={t("audit.details.optic.lcp_at_most_aria")}
                onChange={(event) =>
                  set({
                    maxLcpSeconds: event.target.value.replace(/[^\d.]/g, ""),
                  })
                }
              />
              <span className="o-unit">{t("audit.details.optic.seconds")}</span>
            </label>
          </div>
        </div>
        <div className="o-filter-foot">
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm"
            disabled={draftChips === 0}
            onClick={() =>
              setDraft({ ...EMPTY_PERFORMANCE_FILTERS, query: draft.query })
            }
          >
            {t("audit.details.optic.clear_all")}
          </button>
          <button
            type="button"
            className="o-btn o-btn-primary o-sm"
            aria-live="polite"
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            {shown === 0
              ? t("audit.details.optic.no_checks_match")
              : shown === rows.length
                ? t("audit.details.optic.show_all_checks", {
                    count: fmtInt(shown),
                  })
                : t("audit.details.optic.show_some_checks", {
                    shown: fmtInt(shown),
                    total: fmtInt(rows.length),
                  })}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
