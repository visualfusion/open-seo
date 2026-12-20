import { WarningIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import { formatLocationLabel } from "@/shared/keyword-locations";
import type { KeywordResearchRow } from "@/types/keywords";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import {
  competitionLabel,
  cssVars,
  difficultyBand,
  fmtDecimal,
  fmtInt,
  intentColor,
} from "@/client/components/optic";
import { SerpColumn } from "./SerpColumn";
import { TrendChart, trendRange } from "./TrendChart";
import { normalizeKeyword } from "@/shared/keyword-text";
import { formatUsd } from "@/client/lib/money";
import { useMoney } from "@/client/lib/useMoney";

const BAND_LABEL_KEY: Record<string, string> = {
  Easy: "keywords.optic.difficulty_easy",
  Medium: "keywords.optic.difficulty_medium",
  Hard: "keywords.optic.difficulty_hard",
  "Very hard": "keywords.optic.difficulty_very_hard",
};

const COMPETITION_LABEL_KEY: Record<string, string> = {
  Low: "keywords.optic.competition_low",
  Medium: "keywords.optic.competition_medium",
  High: "keywords.optic.competition_high",
};

/**
 * The keyword in focus: its numbers, a year of monthly searches, and who
 * ranks for it. It follows the row picked in the table.
 */
export function OverviewPanel({
  controller,
  keyword,
  onResearch,
}: {
  controller: KeywordResearchControllerState;
  keyword: KeywordResearchRow;
  /** Opens the keyword as its own search. */
  onResearch: (keyword: string) => void;
}) {
  const { locale, t } = useLocale();
  const money = useMoney();
  const band = difficultyBand(keyword.keywordDifficulty);
  const competition = competitionLabel(keyword.competition);
  const isSeed =
    normalizeKeyword(keyword.keyword) ===
    normalizeKeyword(controller.searchedKeyword);
  const range = trendRange(keyword.trend, locale);
  const area = controller.locationName
    ? formatLocationLabel(controller.locationName)
    : null;

  return (
    <section
      className="o-panel o-overview o-thick o-cast"
      aria-labelledby="kw-title"
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="kw-title" title={keyword.keyword}>
              {keyword.keyword}
            </h2>
            {keyword.intent !== "unknown" ? (
              <span className="o-tag">
                <i
                  className="o-dot"
                  style={cssVars({ "--c": intentColor(keyword.intent) })}
                />
                {t(`keywords.intents.${keyword.intent}.label`)}
              </span>
            ) : null}
            <span className="o-grow" />
            {isSeed ? null : (
              <button
                type="button"
                className="o-btn o-btn-quiet o-sm"
                onClick={() => onResearch(keyword.keyword)}
                title={t("keywords.optic.research_new_tab")}
              >
                <MagnifyingGlassIcon aria-hidden />
                {t("keywords.optic.research_keyword")}
              </button>
            )}
          </div>
          {controller.showApproximateMatchNotice &&
          controller.rows[0]?.keyword === keyword.keyword ? (
            <p className="o-notice" role="status">
              <WarningIcon aria-hidden />
              <span>
                {t("keywords.optic.approximate_notice", {
                  keyword: controller.searchedKeyword,
                })}
              </span>
            </p>
          ) : null}
          <dl
            className="o-metrics"
            ref={controller.firstResultRef}
            data-result="overview"
          >
            <Metric
              label={
                area
                  ? t("keywords.optic.monthly_volume_in", { area })
                  : t("keywords.optic.monthly_volume")
              }
            >
              <span className="o-v">{fmtInt(keyword.searchVolume)}</span>
            </Metric>
            <Metric label={t("keywords.optic.keyword_difficulty")}>
              {keyword.keywordDifficulty == null || !band ? (
                <span
                  className="o-v o-nil"
                  title={t("keywords.optic.not_available_kw_country")}
                >
                  –
                </span>
              ) : (
                <>
                  <span className="o-v">{keyword.keywordDifficulty}</span>
                  <span
                    className="o-band-word"
                    style={cssVars({
                      "--c": band.color,
                      "--c-text": band.text,
                    })}
                  >
                    {BAND_LABEL_KEY[band.label]
                      ? t(BAND_LABEL_KEY[band.label])
                      : band.label}
                  </span>
                </>
              )}
            </Metric>
            <Metric label={t("keywords.optic.cost_per_click")}>
              <span className={keyword.cpc == null ? "o-v o-nil" : "o-v"}>
                {formatUsd(keyword.cpc, money)}
              </span>
            </Metric>
            <Metric label={t("keywords.overview.competition")}>
              <span
                className={keyword.competition == null ? "o-v o-nil" : "o-v"}
              >
                {fmtDecimal(keyword.competition)}
              </span>
              {competition ? (
                <span className="o-u">
                  {COMPETITION_LABEL_KEY[competition]
                    ? t(COMPETITION_LABEL_KEY[competition])
                    : competition}
                </span>
              ) : null}
            </Metric>
          </dl>
        </div>
        <div className="o-trend-wrap">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {t("keywords.optic.monthly_searches")}
              {range ? <span className="o-hint">{range}</span> : null}
            </h3>
          </div>
          <TrendChart
            trend={keyword.trend}
            label={t("keywords.optic.monthly_searches_for", {
              keyword: keyword.keyword,
            })}
          />
        </div>
      </div>
      <SerpColumn controller={controller} />
    </section>
  );
}

function Metric({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="o-metric">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
