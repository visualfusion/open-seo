import { useState } from "react";
import { useStore } from "@tanstack/react-form";
import { useLocale } from "@/client/lib/i18n";
import {
  parseIntentFilter,
  type KeywordFilterValues,
} from "@/client/features/keywords/keywordResearchTypes";
import { applyKeywordFiltersAndSort } from "@/client/features/keywords/hooks/useKeywordFiltering";
import type { KeywordResearchRow } from "@/types/keywords";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { FilterPanel } from "./FilterPanel";
import {
  activeGroups,
  FILTER_GROUPS,
  FILTER_KEYS,
  type FilterGroup,
} from "./filterGroups";
import { FilterChip, FilterSheet, fmtCompact } from "@/client/components/optic";
import { rangeText } from "@/client/components/optic";
import { formatAmount, type Money } from "@/client/lib/money";
import { useMoney } from "@/client/lib/useMoney";

export function useFilterValues(controller: KeywordResearchControllerState) {
  return useStore(controller.filtersForm.store, (state) => state.values);
}

function setFields(
  controller: KeywordResearchControllerState,
  patch: Partial<KeywordFilterValues>,
) {
  for (const key of FILTER_KEYS) {
    const value = patch[key];
    if (value !== undefined) controller.filtersForm.setFieldValue(key, value);
  }
}

export function clearGroup(
  controller: KeywordResearchControllerState,
  group: FilterGroup,
) {
  setFields(
    controller,
    Object.fromEntries(FILTER_GROUPS[group].map((key) => [key, ""])),
  );
}

type TranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

function groupSummary(
  group: FilterGroup,
  values: KeywordFilterValues,
  t: TranslateFn,
  money: Money,
): [string, string] {
  switch (group) {
    case "include":
      return [t("keywords.optic.chip_includes"), values.include];
    case "exclude":
      return [t("keywords.optic.chip_excludes"), values.exclude];
    case "volume":
      return [
        t("keywords.results.table.columns.volume"),
        rangeText(values.minVol, values.maxVol, (n) => fmtCompact(n)),
      ];
    case "kd":
      return [
        t("keywords.results.filters.difficulty"),
        rangeText(values.minKd, values.maxKd, (n) => String(n)),
      ];
    case "cpc":
      return [
        t("keywords.results.table.columns.cpc"),
        rangeText(values.minCpc, values.maxCpc, (n) => formatAmount(n, money)),
      ];
    case "intent": {
      const intents = parseIntentFilter(values.intents);
      return [
        t("keywords.results.table.columns.intent"),
        intents.length > 2
          ? t("keywords.optic.intent_types_count", { count: intents.length })
          : intents
              .map((intent) => t(`keywords.intents.${intent}.label`))
              .join(", "),
      ];
    }
  }
}

/**
 * For an empty filtered table: the one filter whose removal brings back the
 * most keywords, and how many.
 */
export function bestFilterToRemove(
  rows: KeywordResearchRow[],
  values: KeywordFilterValues,
  t: TranslateFn,
  money: Money,
): { group: FilterGroup; label: string; gain: number } | null {
  let best: { group: FilterGroup; label: string; gain: number } | null = null;
  for (const group of activeGroups(values)) {
    const without = {
      ...values,
      ...Object.fromEntries(FILTER_GROUPS[group].map((key) => [key, ""])),
    };
    const gain = applyKeywordFiltersAndSort({
      rows,
      money,
      filters: without,
      sortField: "searchVolume",
      sortDir: "desc",
    }).length;
    if (gain > 0 && (!best || gain > best.gain)) {
      const [name, value] = groupSummary(group, values, t, money);
      best = { group, label: `${name} ${value}`, gain };
    }
  }
  return best;
}

/** The applied filters as chips, and the Filter button that edits them. */
export function FilterControls({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  const values = useFilterValues(controller);
  const money = useMoney();
  const [open, setOpen] = useState(false);
  // The sheet edits a draft. The table only changes when the sheet closes, so
  // rows don't jump around under it while you adjust.
  const [draft, setDraft] = useState<KeywordFilterValues>(values);
  const groups = activeGroups(values);

  const openSheet = () => {
    setDraft(values);
    // Bring the table up under the search bar first, so the sheet opens below
    // its button with the table in view.
    document
      .querySelector(".o-results")
      ?.scrollIntoView({ block: "start", behavior: "instant" });
    setOpen(true);
  };
  const applyAndClose = () => {
    setFields(controller, draft);
    setOpen(false);
  };

  return (
    <div className="o-filters">
      {groups.map((group) => {
        const [name, value] = groupSummary(group, values, t, money);
        return (
          <FilterChip
            key={group}
            name={name}
            value={value}
            onEdit={openSheet}
            onRemove={() => clearGroup(controller, group)}
          />
        );
      })}
      <FilterSheet
        open={open}
        onOpen={openSheet}
        onClose={applyAndClose}
        active={groups.length}
      >
        <FilterPanel
          rows={controller.rows}
          values={draft}
          onChange={(patch) =>
            setDraft((current) => ({ ...current, ...patch }))
          }
          onApply={applyAndClose}
        />
      </FilterSheet>
    </div>
  );
}
