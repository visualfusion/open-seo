import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import {
  fmtCompact,
  fmtInt,
  RangeFilter,
  Seg,
} from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import {
  EMPTY_DRAFT,
  type CitationDraft,
  type CitationNoun,
  type RangeSpec,
} from "./citationFilters";

export function BrandLookupFilterPanel({
  noun,
  values,
  onChange,
  onApply,
  shown,
  total,
  platforms,
  range,
  rangeData,
  placeholders,
}: {
  noun: CitationNoun;
  /** The draft being edited. */
  values: CitationDraft;
  onChange: (patch: Partial<CitationDraft>) => void;
  onApply: () => void;
  /** How many rows the draft would show, before it's applied. */
  shown: number;
  total: number;
  /** The platforms these rows come from. One platform needs no filter. */
  platforms: ("chat_gpt" | "google")[];
  range: RangeSpec;
  rangeData: (number | null)[];
  placeholders: { include: string; exclude: string };
}) {
  const { t } = useLocale();
  const hasAny = Object.values(values).some((value) => value.trim() !== "");
  return (
    <>
      <div className="o-pop-h">
        <b>{t("brand_lookup.details.filter_title", { title: noun.title })}</b>
        <span>{t("brand_lookup.details.applies_when_you_close")}</span>
      </div>
      <div className="o-filter-body">
        <div className="o-fgroup">
          <div className="o-terms">
            <label>
              <span>{t("brand_lookup.details.include_words")}</span>
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={values.include}
                  placeholder={placeholders.include}
                  aria-label={t("brand_lookup.details.include_words_aria")}
                  onChange={(event) =>
                    onChange({ include: event.target.value })
                  }
                />
              </span>
            </label>
            <label>
              <span>{t("brand_lookup.details.exclude_words")}</span>
              <span className="o-field">
                <MinusIcon aria-hidden />
                <input
                  value={values.exclude}
                  placeholder={placeholders.exclude}
                  aria-label={t("brand_lookup.details.exclude_words_aria")}
                  onChange={(event) =>
                    onChange({ exclude: event.target.value })
                  }
                />
              </span>
            </label>
          </div>
        </div>
        <RangeFilter
          title={range.title}
          stops={range.stops}
          openEnded
          data={rangeData}
          min={values.min}
          max={values.max}
          format={(n) => fmtCompact(n)}
          onChange={(min, max) => onChange({ min, max })}
          presets={range.presets}
        />
        {platforms.length > 1 ? (
          <div className="o-fgroup">
            <div className="o-fgroup-h">
              <b>{t("brand_lookup.citations.col_platform")}</b>
              <span className="o-hint">
                {values.platform
                  ? formatPlatformLabel(
                      values.platform === "google" ? "google" : "chat_gpt",
                    )
                  : t("brand_lookup.details.any")}
              </span>
            </div>
            <Seg
              block
              label={t("brand_lookup.citations.col_platform")}
              value={values.platform || "all"}
              onChange={(value) =>
                onChange({ platform: value === "all" ? "" : value })
              }
              options={[
                { value: "all", label: t("common.all") },
                { value: "chat_gpt", label: "ChatGPT" },
                { value: "google", label: "Google AI Overview" },
              ]}
            />
          </div>
        ) : null}
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={() => onChange(EMPTY_DRAFT)}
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
            ? t("brand_lookup.details.show_no_match", { noun: noun.many })
            : shown === total
              ? t("brand_lookup.details.show_all_count", {
                  count: fmtInt(shown),
                  noun: shown === 1 ? noun.one : noun.many,
                })
              : t("brand_lookup.details.show_count_of_total", {
                  shown: fmtInt(shown),
                  total: fmtInt(total),
                  noun: noun.many,
                })}
        </button>
      </div>
    </>
  );
}
