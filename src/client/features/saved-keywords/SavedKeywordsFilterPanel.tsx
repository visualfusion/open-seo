import { useMemo } from "react";
import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import {
  fmtCompact,
  fmtInt,
  RangeFilter,
  Spinner,
} from "@/client/components/optic";
import type { SavedKeywordRow } from "@/types/keywords";
import {
  activeGroups,
  compileSavedKeywordsFilters,
  EMPTY_SAVED_KEYWORDS_FILTERS,
  matchesSavedKeywordFilters,
  type SavedKeywordsFilterValues,
} from "./savedKeywordsFilterTypes";

const VOLUME_STOPS = [
  0, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000,
];
const CPC_STOPS = [0, 0.25, 0.5, 1, 2, 3, 5, 8, 12, 20, 35, 50];
const KD_STOPS = Array.from({ length: 21 }, (_, index) => index * 5);

/**
 * The filter sheet's body. It edits a draft; the apply button counts what the
 * draft would show among `rows` (every saved keyword in the chosen tags).
 */
export function SavedKeywordsFilterPanel({
  rows,
  values,
  onChange,
  onApply,
}: {
  /** Undefined while every saved keyword is still loading. */
  rows: SavedKeywordRow[] | undefined;
  values: SavedKeywordsFilterValues;
  onChange: (patch: Partial<SavedKeywordsFilterValues>) => void;
  onApply: () => void;
}) {
  const { t } = useLocale();
  const shown = useMemo(() => {
    if (!rows) return null;
    const filters = compileSavedKeywordsFilters(values);
    return rows.filter((row) => matchesSavedKeywordFilters(row, filters, []))
      .length;
  }, [rows, values]);
  const loaded = rows ?? [];
  const hasAny = activeGroups(values).length > 0;
  const words = [values.include, values.exclude]
    .flatMap((value) => value.split(/[,+]/))
    .filter((term) => term.trim() !== "").length;

  return (
    <>
      <div className="o-pop-h">
        <b>{t("saved_keywords.optic.filter_title")}</b>
        <span>{t("keywords.optic.applies_on_close")}</span>
      </div>
      <div className="o-filter-body">
        <div className="o-fgroup">
          <div className="o-fgroup-h">
            <b>{t("saved_keywords.optic.words")}</b>
            <span className="o-hint o-tnum">
              {words === 0
                ? t("keywords.optic.any")
                : words === 1
                  ? t("saved_keywords.optic.word_one")
                  : t("saved_keywords.optic.word_many", { count: words })}
            </span>
            {words > 0 ? (
              <button
                type="button"
                onClick={() => onChange({ include: "", exclude: "" })}
              >
                {t("keywords.optic.clear")}
              </button>
            ) : null}
          </div>
          <div className="o-terms">
            <label>
              <span>{t("saved_keywords.optic.include")}</span>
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
              <span>{t("saved_keywords.optic.exclude")}</span>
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
          data={loaded.map((row) => row.searchVolume)}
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
          data={loaded.map((row) => row.keywordDifficulty)}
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
          data={loaded.map((row) => row.cpc)}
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
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={() => onChange(EMPTY_SAVED_KEYWORDS_FILTERS)}
        >
          {t("ui.details.clear_all")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          aria-live="polite"
          onClick={onApply}
        >
          {shown == null ? (
            <>
              <Spinner size="xs" />
              {t("saved_keywords.optic.counting_keywords")}
            </>
          ) : shown === 0 ? (
            t("keywords.optic.no_keywords_match")
          ) : shown === loaded.length ? (
            t("keywords.optic.show_all_keywords", { count: fmtInt(shown) })
          ) : (
            t("keywords.optic.show_some_keywords", {
              count: fmtInt(shown),
              total: fmtInt(loaded.length),
            })
          )}
        </button>
      </div>
    </>
  );
}
