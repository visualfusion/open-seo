import { useState } from "react";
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
  AuditFilterSheet,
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
    <AuditFilterSheet
      title={t("audit.details.optic.lh_checks_aria")}
      noun={t("audit.details.optic.filter_noun_checks")}
      open={open}
      hasChips={hasChips}
      active={draftChips > 0}
      shown={shown}
      total={rows.length}
      onOpen={() => {
        setDraft(filters);
        setOpen(true);
      }}
      onApply={() => {
        onApply(draft);
        setOpen(false);
      }}
      onClear={() =>
        setDraft({ ...EMPTY_PERFORMANCE_FILTERS, query: draft.query })
      }
    >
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
            <button type="button" onClick={() => set({ maxLcpSeconds: "" })}>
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
    </AuditFilterSheet>
  );
}
