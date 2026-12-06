import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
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
import { getAuditPages } from "@/serverFunctions/audit";
import {
  EMPTY_PAGES_FILTERS,
  toPagesQuery,
  type PagesFilters,
} from "@/client/features/audit/results/AuditResultsTableFilterLogic";
import type { AuditRef } from "@/client/features/audit/results/issueData";
import {
  ChoiceGroup,
  NumberRange,
  type FilterChip,
} from "@/client/features/audit/results/filterParts";

function getStatusChoices(locale: Locale) {
  return [
    {
      value: "all",
      label: getTranslation("audit.details.optic.choice_any", locale),
    },
    { value: "ok", label: "2xx" },
    { value: "redirect", label: "3xx" },
    {
      value: "error",
      label: getTranslation("audit.details.optic.choice_error_codes", locale),
    },
    {
      value: "missing",
      label: getTranslation("audit.details.optic.choice_no_status", locale),
    },
  ] as const;
}

function getFetchChoices(locale: Locale) {
  return [
    {
      value: "all",
      label: getTranslation("audit.details.optic.choice_any", locale),
    },
    { value: "ok", label: getTranslation("audit.filters.read", locale) },
    { value: "error", label: getTranslation("audit.failed", locale) },
    {
      value: "blocked",
      label: getTranslation("audit.filters.blocked", locale),
    },
    {
      value: "rate_limited",
      label: getTranslation("audit.filters.rate_limited", locale),
    },
  ] as const;
}

function getAltChoices(locale: Locale) {
  return [
    {
      value: "all",
      label: getTranslation("audit.details.optic.choice_any", locale),
    },
    {
      value: "yes",
      label: getTranslation("audit.details.optic.choice_missing_alt", locale),
    },
    {
      value: "no",
      label: getTranslation("audit.details.optic.choice_all_alt", locale),
    },
  ] as const;
}

function labelOf<T extends string>(
  choices: readonly { value: T; label: string }[],
  value: T,
) {
  return choices.find((choice) => choice.value === value)?.label ?? value;
}

function rangeLabel(min: string, max: string, unit: string, locale: Locale) {
  if (min && max) return `${min}–${max}${unit}`;
  if (min) return `${min}${unit}+`;
  return getTranslation("audit.details.optic.range_up_to", locale, {
    max,
    unit,
  });
}

export function chipsFor(
  filters: PagesFilters,
  set: (patch: Partial<PagesFilters>) => void,
  locale: Locale = getCurrentLocale(),
): FilterChip[] {
  const statusChoices = getStatusChoices(locale);
  const fetchChoices = getFetchChoices(locale);
  const altChoices = getAltChoices(locale);
  const chips: FilterChip[] = [];
  if (filters.status !== "all")
    chips.push({
      id: "status",
      name: getTranslation("audit.details.optic.fact_status", locale),
      value: labelOf(statusChoices, filters.status),
      clear: () => set({ status: "all" }),
    });
  if (filters.fetchClass !== "all")
    chips.push({
      id: "fetch",
      name: getTranslation("audit.details.optic.chip_crawl", locale),
      value: labelOf(fetchChoices, filters.fetchClass),
      clear: () => set({ fetchClass: "all" }),
    });
  if (filters.missingAlt !== "all")
    chips.push({
      id: "alt",
      name: getTranslation("audit.columns.images", locale),
      value: labelOf(altChoices, filters.missingAlt),
      clear: () => set({ missingAlt: "all" }),
    });
  if (filters.minWords || filters.maxWords)
    chips.push({
      id: "words",
      name: getTranslation("audit.columns.words", locale),
      value: rangeLabel(filters.minWords, filters.maxWords, "", locale),
      clear: () => set({ minWords: "", maxWords: "" }),
    });
  if (filters.minResponseMs || filters.maxResponseMs)
    chips.push({
      id: "speed",
      name: getTranslation("audit.details.optic.fact_response", locale),
      value: rangeLabel(
        filters.minResponseMs,
        filters.maxResponseMs,
        ` ${getTranslation("audit.details.optic.ms_unit", locale)}`,
        locale,
      ),
      clear: () => set({ minResponseMs: "", maxResponseMs: "" }),
    });
  return chips;
}

export function PagesFilterSheet({
  auditRef,
  filters,
  hasChips,
  totalCount,
  onApply,
}: {
  auditRef: AuditRef;
  filters: PagesFilters;
  hasChips: boolean;
  totalCount: number;
  onApply: (filters: PagesFilters) => void;
}) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  // The sheet edits a draft; the table changes when it closes.
  const [draft, setDraft] = useState(filters);
  const set = (patch: Partial<PagesFilters>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const countQuery = useQuery({
    queryKey: ["audit-pages-count", auditRef, draft],
    enabled: open,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await getAuditPages({
          data: { ...auditRef, ...toPagesQuery(draft), page: 1, pageSize: 1 },
        })
      ).totalCount,
  });
  const shown = countQuery.data;
  const draftChips = chipsFor(draft, set, locale).length;
  const statusChoices = getStatusChoices(locale);
  const fetchChoices = getFetchChoices(locale);
  const altChoices = getAltChoices(locale);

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
          <b>{t("audit.details.optic.filter_pages_title")}</b>
          <span>{t("audit.details.optic.applies_on_close")}</span>
        </div>
        <div className="o-sheet-body">
          <ChoiceGroup
            title={t("audit.details.optic.fact_status")}
            choices={statusChoices}
            value={draft.status}
            onChange={(status) => set({ status })}
          />
          <ChoiceGroup
            title={t("audit.filters.fetch_class")}
            choices={fetchChoices}
            value={draft.fetchClass}
            onChange={(fetchClass) => set({ fetchClass })}
          />
          <ChoiceGroup
            title={t("audit.columns.images")}
            choices={altChoices}
            value={draft.missingAlt}
            onChange={(missingAlt) => set({ missingAlt })}
          />
          <NumberRange
            title={t("audit.columns.words")}
            min={draft.minWords}
            max={draft.maxWords}
            onChange={(minWords, maxWords) => set({ minWords, maxWords })}
          />
          <NumberRange
            title={t("audit.details.optic.response_time")}
            unit={t("audit.details.optic.ms_unit")}
            min={draft.minResponseMs}
            max={draft.maxResponseMs}
            onChange={(minResponseMs, maxResponseMs) =>
              set({ minResponseMs, maxResponseMs })
            }
          />
        </div>
        <div className="o-filter-foot">
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm"
            disabled={draftChips === 0}
            onClick={() =>
              setDraft({ ...EMPTY_PAGES_FILTERS, query: draft.query })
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
            {shown == null
              ? t("audit.details.optic.show_pages")
              : shown === 0
                ? t("audit.details.optic.no_pages_match")
                : shown === totalCount
                  ? t("audit.details.optic.show_all_pages", {
                      count: fmtInt(shown),
                    })
                  : t("audit.details.optic.show_some_pages", {
                      shown: fmtInt(shown),
                      total: fmtInt(totalCount),
                    })}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

const GHOST = [44, 30, 52, 38, 48, 34];

export function PagesGhost() {
  const { t } = useLocale();
  return (
    <div
      className="o-tbl o-skeleton o-pages-ghost"
      aria-busy
      aria-label={t("audit.details.optic.loading_pages_aria")}
    >
      {GHOST.map((width, index) => (
        <div key={index} className="o-row" aria-hidden>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: `${width}%` }} />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: 34, height: 14 }} />
          </span>
          <span className="o-cell">
            <span className="o-ghost" style={{ width: `${width + 20}%` }} />
          </span>
          <span className="o-cell">
            <span
              className="o-ghost"
              style={{ width: 40, marginLeft: "auto" }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}
