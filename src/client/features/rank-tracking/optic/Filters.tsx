import { FilterChip, FilterSheet, fmtInt } from "@/client/components/optic";
import { useMemo, useState } from "react";
import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { fmtCompact, RangeFilter, rangeText } from "@/client/components/optic";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import {
  cpcRangeFormat,
  formatAmount,
  fromUsd,
  type Money,
} from "@/client/lib/money";
import { useMoney } from "@/client/lib/useMoney";
import type { RankTrackingRow } from "@/types/schemas/rank-tracking";
import {
  applyFilters,
  EMPTY_FILTERS,
  type Filters,
} from "../RankTrackingFilters";
import type { Device } from "./positions";
import { PositionFilter, positionText } from "./PositionFilter";

const GROUPS = {
  include: ["include"],
  exclude: ["exclude"],
  desktop: ["minDesktopPos", "maxDesktopPos"],
  mobile: ["minMobilePos", "maxMobilePos"],
  volume: ["minVolume", "maxVolume"],
  kd: ["minKd", "maxKd"],
  cpc: ["minCpc", "maxCpc"],
} as const satisfies Record<string, readonly (keyof Filters)[]>;

type Group = keyof typeof GROUPS;

const GROUP_KEYS: Group[] = [
  "include",
  "exclude",
  "desktop",
  "mobile",
  "volume",
  "kd",
  "cpc",
];

function activeGroups(values: Filters): Group[] {
  return GROUP_KEYS.filter((group) =>
    GROUPS[group].some((key) => values[key].trim() !== ""),
  );
}

export function clearedGroup(values: Filters, group: Group): Filters {
  return {
    ...values,
    ...Object.fromEntries(GROUPS[group].map((key) => [key, ""])),
  };
}

function groupSummary(
  group: Group,
  v: Filters,
  t: (key: string) => string = getTranslation,
  money: Money,
): [string, string] {
  switch (group) {
    case "include":
      return [t("ranks.details.filter_includes"), v.include];
    case "exclude":
      return [t("ranks.details.filter_excludes"), v.exclude];
    case "desktop":
      return [
        t("ranks.desktop"),
        positionText(v.minDesktopPos, v.maxDesktopPos),
      ];
    case "mobile":
      return [t("ranks.mobile"), positionText(v.minMobilePos, v.maxMobilePos)];
    case "volume":
      return [
        t("ranks.suggestions.col_volume"),
        rangeText(v.minVolume, v.maxVolume, fmtCompact),
      ];
    case "kd":
      return [
        t("ranks.details.difficulty"),
        rangeText(v.minKd, v.maxKd, String),
      ];
    case "cpc":
      return [
        t("ranks.cpc"),
        rangeText(v.minCpc, v.maxCpc, (n) => formatAmount(n, money)),
      ];
  }
}

/** For an empty filtered table: the one filter whose removal brings back the most keywords. */
export function bestFilterToRemove(
  rows: RankTrackingRow[],
  values: Filters,
  t: ((key: string) => string) | undefined,
  money: Money,
) {
  let best: { group: Group; label: string; gain: number } | null = null;
  for (const group of activeGroups(values)) {
    const gain = applyFilters(rows, clearedGroup(values, group), money).length;
    if (gain > 0 && (!best || gain > best.gain)) {
      const [name, value] = groupSummary(group, values, t, money);
      best = { group, label: `${name} ${value}`, gain };
    }
  }
  return best;
}

/** The applied filters as chips, and the button that opens the sheet to edit them. */
export function FilterControls({
  rows,
  values,
  devices,
  depth,
  onApply,
}: {
  rows: RankTrackingRow[];
  values: Filters;
  /** How deep the tracker looks; bands below it can't happen. */
  depth: number;
  /** The devices this tracker checks; only those get a position filter. */
  devices: Device[];
  onApply: (values: Filters) => void;
}) {
  const { t } = useLocale();
  const money = useMoney();
  const [open, setOpen] = useState(false);
  // The sheet edits a draft. The table changes when it closes, so rows don't
  // jump around under it while you adjust.
  const [draft, setDraft] = useState<Filters>(values);
  const groups = activeGroups(values);

  const openSheet = () => {
    setDraft(values);
    // Bring the table up under the bar first, so the sheet opens below its
    // button with the table in view.
    document
      .querySelector(".rt-keywords")
      ?.scrollIntoView({ block: "start", behavior: "instant" });
    setOpen(true);
  };
  const applyAndClose = () => {
    if (JSON.stringify(draft) !== JSON.stringify(values)) onApply(draft);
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
            onRemove={() => onApply(clearedGroup(values, group))}
          />
        );
      })}
      <FilterSheet
        open={open}
        onOpen={openSheet}
        onClose={applyAndClose}
        active={groups.length}
        className="o-area-rank-tracking rt-filter-pop"
      >
        <FilterPanel
          rows={rows}
          values={draft}
          devices={devices}
          depth={depth}
          onChange={(patch) =>
            setDraft((current) => ({ ...current, ...patch }))
          }
          onApply={applyAndClose}
        />
      </FilterSheet>
    </div>
  );
}

const VOLUME_STOPS = [
  0, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000,
];
const CPC_STOPS = [0, 0.25, 0.5, 1, 2, 3, 5, 8, 12, 20, 35, 50];
const KD_STOPS = Array.from({ length: 21 }, (_, index) => index * 5);

function FilterPanel({
  rows,
  values,
  devices,
  depth,
  onChange,
  onApply,
}: {
  rows: RankTrackingRow[];
  values: Filters;
  devices: Device[];
  depth: number;
  onChange: (patch: Partial<Filters>) => void;
  onApply: () => void;
}) {
  const { t } = useLocale();
  const money = useMoney();
  // How many keywords the draft would show, before it's applied.
  const shown = useMemo(
    () => applyFilters(rows, values, money).length,
    [rows, values, money],
  );
  const hasAny = activeGroups(values).length > 0;

  return (
    <>
      <div className="o-pop-h">
        <b>{t("ranks.details.filter_keywords")}</b>
        <span>{t("ranks.details.applies_on_close")}</span>
      </div>
      <div className="o-filter-body">
        <div className="o-fgroup">
          <div className="o-terms">
            <label>
              <span>{t("ranks.details.include_words")}</span>
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={values.include}
                  placeholder={t("ranks.details.include_words_placeholder")}
                  aria-label={t("ranks.details.include_words_aria")}
                  onChange={(event) =>
                    onChange({ include: event.target.value })
                  }
                />
              </span>
            </label>
            <label>
              <span>{t("ranks.details.exclude_words")}</span>
              <span className="o-field">
                <MinusIcon aria-hidden />
                <input
                  value={values.exclude}
                  placeholder={t("ranks.details.exclude_words_placeholder")}
                  aria-label={t("ranks.details.exclude_words_aria")}
                  onChange={(event) =>
                    onChange({ exclude: event.target.value })
                  }
                />
              </span>
            </label>
          </div>
        </div>

        {devices.includes("desktop") ? (
          <PositionFilter
            title={
              devices.length > 1
                ? t("ranks.filters.desktop_position")
                : t("ranks.position")
            }
            positions={rows.map((row) => row.desktop.position)}
            checked={rows.filter((row) => row.desktop.checkedAt).length}
            depth={depth}
            min={values.minDesktopPos}
            max={values.maxDesktopPos}
            onChange={(min, max) =>
              onChange({ minDesktopPos: min, maxDesktopPos: max })
            }
          />
        ) : null}
        {devices.includes("mobile") ? (
          <PositionFilter
            title={
              devices.length > 1
                ? t("ranks.filters.mobile_position")
                : t("ranks.position")
            }
            positions={rows.map((row) => row.mobile.position)}
            checked={rows.filter((row) => row.mobile.checkedAt).length}
            depth={depth}
            min={values.minMobilePos}
            max={values.maxMobilePos}
            onChange={(min, max) =>
              onChange({ minMobilePos: min, maxMobilePos: max })
            }
          />
        ) : null}

        <RangeFilter
          title={t("ranks.filters.volume")}
          stops={VOLUME_STOPS}
          openEnded
          data={rows.map((row) => row.searchVolume)}
          min={values.minVolume}
          max={values.maxVolume}
          format={(n) => fmtCompact(n)}
          onChange={(min, max) => onChange({ minVolume: min, maxVolume: max })}
          presets={[
            { label: t("ranks.details.under_1k"), min: "", max: "999" },
            { label: "100+", min: "100", max: "" },
            { label: "1K+", min: "1000", max: "" },
            { label: "10K+", min: "10000", max: "" },
          ]}
        />
        <RangeFilter
          title={t("ranks.filters.kd")}
          stops={KD_STOPS}
          data={rows.map((row) => row.keywordDifficulty)}
          min={values.minKd}
          max={values.maxKd}
          format={(n) => String(n)}
          onChange={(min, max) => onChange({ minKd: min, maxKd: max })}
          presets={[
            { label: t("ranks.details.kd_easy"), min: "", max: "29" },
            { label: t("ranks.details.kd_medium"), min: "30", max: "49" },
            { label: t("ranks.details.kd_hard"), min: "50", max: "69" },
            { label: t("ranks.details.kd_very_hard"), min: "70", max: "" },
          ]}
        />
        <RangeFilter
          title={t("ranks.details.cost_per_click")}
          {...cpcRangeFormat(money)}
          stops={CPC_STOPS}
          openEnded
          step="0.01"
          data={rows.map((row) =>
            row.cpc == null ? null : fromUsd(row.cpc, money),
          )}
          min={values.minCpc}
          max={values.maxCpc}
          onChange={(min, max) => onChange({ minCpc: min, maxCpc: max })}
        />
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          {t("ranks.filters.clear_all")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          aria-live="polite"
          onClick={onApply}
        >
          {shown === 0
            ? t("ranks.details.no_keywords_match")
            : shown === rows.length
              ? t("ranks.details.show_all_keywords", { count: fmtInt(shown) })
              : t("ranks.details.show_some_keywords", {
                  shown: fmtInt(shown),
                  total: fmtInt(rows.length),
                })}
        </button>
      </div>
    </>
  );
}
