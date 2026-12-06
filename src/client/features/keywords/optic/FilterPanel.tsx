import { useMemo } from "react";
import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  EMPTY_FILTERS,
  KEYWORD_INTENT_ORDER,
  parseIntentFilter,
  toggleIntentFilter,
  type KeywordFilterValues,
} from "@/client/features/keywords/keywordResearchTypes";
import { applyKeywordFiltersAndSort } from "@/client/features/keywords/hooks/useKeywordFiltering";
import type { KeywordResearchRow } from "@/types/keywords";
import { activeGroups } from "./filterGroups";
import {
  cssVars,
  fmtCompact,
  fmtInt,
  intentColor,
} from "@/client/components/optic";
import { RangeFilter } from "@/client/components/optic";

const VOLUME_STOPS = [
  0, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000,
];
const CPC_STOPS = [0, 0.25, 0.5, 1, 2, 3, 5, 8, 12, 20, 35, 50];
const KD_STOPS = Array.from({ length: 21 }, (_, index) => index * 5);

export function FilterPanel({
  rows,
  values,
  onChange,
  onApply,
}: {
  rows: KeywordResearchRow[];
  /** The draft being edited. */
  values: KeywordFilterValues;
  onChange: (patch: Partial<KeywordFilterValues>) => void;
  onApply: () => void;
}) {
  const { t } = useLocale();
  // How many keywords the draft would show, before it's applied.
  const shown = useMemo(
    () =>
      applyKeywordFiltersAndSort({
        rows,
        filters: values,
        sortField: "searchVolume",
        sortDir: "desc",
      }).length,
    [rows, values],
  );
  const intentCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows)
      counts.set(row.intent, (counts.get(row.intent) ?? 0) + 1);
    return counts;
  }, [rows]);
  const selectedIntents = parseIntentFilter(values.intents);
  const hasAny = activeGroups(values).length > 0;

  return (
    <>
      <div className="o-pop-h">
        <b>{t("keywords.optic.filter_title")}</b>
        <span>{t("keywords.optic.applies_on_close")}</span>
      </div>
      <div className="o-filter-body">
        <div className="o-fgroup">
          <div className="o-terms">
            <label>
              <span>{t("keywords.optic.include_words")}</span>
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={values.include}
                  placeholder={t("keywords.optic.include_placeholder")}
                  aria-label={t("keywords.optic.include_aria")}
                  onChange={(event) =>
                    onChange({ include: event.target.value })
                  }
                />
              </span>
            </label>
            <label>
              <span>{t("keywords.optic.exclude_words")}</span>
              <span className="o-field">
                <MinusIcon aria-hidden />
                <input
                  value={values.exclude}
                  placeholder={t("keywords.optic.exclude_placeholder")}
                  aria-label={t("keywords.optic.exclude_aria")}
                  onChange={(event) =>
                    onChange({ exclude: event.target.value })
                  }
                />
              </span>
            </label>
          </div>
        </div>

        <RangeFilter
          title={t("keywords.optic.search_volume")}
          stops={VOLUME_STOPS}
          openEnded
          data={rows.map((row) => row.searchVolume)}
          min={values.minVol}
          max={values.maxVol}
          format={(n) => fmtCompact(n)}
          onChange={(min, max) => onChange({ minVol: min, maxVol: max })}
          presets={[
            { label: t("keywords.optic.preset_under_1k"), min: "", max: "999" },
            { label: "100+", min: "100", max: "" },
            { label: "1K+", min: "1000", max: "" },
            { label: "10K+", min: "10000", max: "" },
          ]}
        />
        <RangeFilter
          title={t("keywords.optic.keyword_difficulty")}
          stops={KD_STOPS}
          data={rows.map((row) => row.keywordDifficulty)}
          min={values.minKd}
          max={values.maxKd}
          format={(n) => String(n)}
          onChange={(min, max) => onChange({ minKd: min, maxKd: max })}
          presets={[
            { label: t("keywords.optic.difficulty_easy"), min: "", max: "29" },
            {
              label: t("keywords.optic.difficulty_medium"),
              min: "30",
              max: "49",
            },
            {
              label: t("keywords.optic.difficulty_hard"),
              min: "50",
              max: "69",
            },
            {
              label: t("keywords.optic.difficulty_very_hard"),
              min: "70",
              max: "",
            },
          ]}
        />
        <RangeFilter
          title={t("keywords.optic.cost_per_click")}
          unit="$"
          stops={CPC_STOPS}
          openEnded
          step="0.01"
          data={rows.map((row) => row.cpc)}
          min={values.minCpc}
          max={values.maxCpc}
          format={(n) => `$${n}`}
          onChange={(min, max) => onChange({ minCpc: min, maxCpc: max })}
          presets={[
            {
              label: t("keywords.optic.preset_under_1usd"),
              min: "",
              max: "0.99",
            },
            { label: "$1–$5", min: "1", max: "5" },
            { label: "$5+", min: "5", max: "" },
          ]}
        />

        <div className="o-fgroup">
          <div className="o-fgroup-h">
            <b>{t("keywords.optic.search_intent")}</b>
            <span className="o-hint">
              {selectedIntents.length > 0
                ? t("keywords.results.table.selected_count", {
                    count: selectedIntents.length,
                  })
                : t("keywords.optic.any")}
            </span>
            {selectedIntents.length > 0 ? (
              <button type="button" onClick={() => onChange({ intents: "" })}>
                {t("keywords.optic.clear")}
              </button>
            ) : null}
          </div>
          <div className="o-intents">
            {KEYWORD_INTENT_ORDER.filter(
              (intent) =>
                intent !== "unknown" || (intentCounts.get("unknown") ?? 0) > 0,
            ).map((intent) => {
              const on = selectedIntents.includes(intent);
              const count = intentCounts.get(intent) ?? 0;
              return (
                <button
                  key={intent}
                  type="button"
                  className="o-intent-opt"
                  aria-pressed={on}
                  disabled={count === 0 && !on}
                  onClick={() =>
                    onChange({
                      intents: toggleIntentFilter(values.intents, intent),
                    })
                  }
                >
                  <i
                    className="o-dot"
                    style={cssVars({ "--c": intentColor(intent) })}
                  />
                  {t(`keywords.intents.${intent}.label`)}
                  <span className="o-n">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          {t("ui.details.clear_all")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          aria-live="polite"
          onClick={onApply}
        >
          {shown === 0
            ? t("keywords.optic.no_keywords_match")
            : shown === rows.length
              ? t("keywords.optic.show_all_keywords", {
                  count: fmtInt(shown),
                })
              : t("keywords.optic.show_some_keywords", {
                  count: fmtInt(shown),
                  total: fmtInt(rows.length),
                })}
        </button>
      </div>
    </>
  );
}
