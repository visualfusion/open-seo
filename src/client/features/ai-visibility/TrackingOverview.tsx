import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { InfoIcon, WarningIcon } from "@phosphor-icons/react";
import { cssVars, Seg } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import type { AiTrend, AiTrendMetric } from "@/shared/ai-visibility";
import { Delta, EngineName } from "./marks";
import { SERIES, trendPoints, VisibilityChart } from "./VisibilityChart";
import {
  AiQueryError,
  aiDay,
  aiTrendQueryOptions,
  DEFAULT_AI_TREND_DAYS,
} from "./shared";

type Days = 7 | 28 | 90;

/** Your brand's share of every tracked brand's mentions in the latest run. */
export type ShareOfVoice = { share: number; rank: number; brands: number };

/** What the numbers can't show; an empty period is said by the chart. */
function noticeKey(trend: AiTrend) {
  switch (trend.comparison) {
    case "incomplete":
      return "ai_visibility.details.incomplete_notice_short";
    case "scope_changed":
      return "ai_visibility.details.scope_changed_notice_short";
    default:
      return null;
  }
}

const rate = (value: number | null) =>
  value == null ? null : Math.round(value);

/**
 * The summary at the top of Prompt Tracking: how often AI answers name and
 * cite you over the chosen period, how that compares with the period before,
 * the trend run by run, and the same rates for each AI model.
 */
export function TrackingOverview({
  projectId,
  brand,
  collecting,
  share,
  notices,
}: {
  projectId: string;
  brand: string;
  collecting: boolean;
  /** undefined while the latest answers load. */
  share: ShareOfVoice | null | undefined;
  /** Notices about the latest run, shown under the numbers. */
  notices?: ReactNode;
}) {
  const { t } = useLocale();
  const [days, setDays] = useState<Days>(DEFAULT_AI_TREND_DAYS);
  const query = useQuery(aiTrendQueryOptions(projectId, days));
  const trend = query.data;
  const msgKey = trend ? noticeKey(trend) : null;
  const message = msgKey ? t(msgKey) : null;
  const warning =
    trend?.comparison === "incomplete" || trend?.comparison === "scope_changed";
  const points = trend ? trendPoints(trend) : [];
  const byModel = trend && trend.engines.length > 1 ? trend.engines : null;
  const compared = trend?.comparison === "comparable";

  return (
    <section
      className="o-panel o-thick o-cast o-overview av-overview"
      // One column only once the trend shows a single model, so the panel
      // doesn't widen when the trend arrives.
      data-single={query.isError || (trend && !byModel) ? "" : undefined}
      aria-labelledby="av-brand"
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="av-brand" title={brand}>
              {brand}
            </h2>
            <span className="o-grow" />
            <Seg
              label={t("ai_visibility.details.period")}
              size="sm"
              value={days}
              onChange={setDays}
              options={[
                { value: 7, label: t("ai_visibility.details.days_7") },
                { value: 28, label: t("ai_visibility.details.days_28") },
                { value: 90, label: t("ai_visibility.details.days_90") },
              ]}
            />
          </div>
          {query.isError ? (
            <div className="av-gap-top">
              <AiQueryError
                error={query.error}
                retry={() => void query.refetch()}
                retrying={query.isFetching}
              />
            </div>
          ) : (
            <dl className="o-metrics">
              <Metric
                label={t("ai_visibility.brand_mentions")}
                help={t("ai_visibility.details.brand_mentions_help")}
                value={trend ? rate(trend.mentions.current) : undefined}
                change={trend?.mentions}
                compared={compared}
              />
              <Metric
                label={t("ai_visibility.owned_citations")}
                help={t("ai_visibility.details.owned_citations_help")}
                value={trend ? rate(trend.citations.current) : undefined}
                change={trend?.citations}
                compared={compared}
              />
              <div
                className="o-metric"
                title={t("ai_visibility.details.overview_sov_help")}
              >
                <dt>{t("brand_lookup.sov.title")}</dt>
                <dd>
                  {share === undefined ? (
                    <span className="o-ghost av-ghost-v" />
                  ) : share ? (
                    <>
                      <span className="o-v">{share.share}%</span>
                      <span className="o-u">
                        {t("ai_visibility.details.sov_rank_latest_run", {
                          rank: share.rank,
                          brands: share.brands,
                        })}
                      </span>
                    </>
                  ) : (
                    <span className="o-v o-nil">–</span>
                  )}
                </dd>
              </div>
              <div className="o-metric">
                <dt>{t("ai_visibility.details.answers_collected_title")}</dt>
                <dd>
                  {trend && !trend.current.coverage.expected ? (
                    <span className="o-v o-nil">–</span>
                  ) : trend ? (
                    <>
                      <span className="o-v">
                        {trend.current.coverage.answered}
                      </span>
                      <span className="o-u">
                        {t("ai_visibility.details.of_count", {
                          count: trend.current.coverage.expected,
                        })}
                      </span>
                    </>
                  ) : (
                    <span className="o-ghost av-ghost-v" />
                  )}
                </dd>
              </div>
            </dl>
          )}
          {message ? (
            <p
              className="o-notice av-notice"
              data-tone={warning ? "warn" : "info"}
              role="status"
            >
              {warning ? <WarningIcon aria-hidden /> : <InfoIcon aria-hidden />}
              <span>{message}</span>
            </p>
          ) : null}
          {notices}
        </div>
        <div className="o-trend-wrap">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {t("ai_visibility.trend_title")}
              {trend ? (
                <span className="o-hint">
                  {aiDay(trend.current.start)} – {aiDay(trend.current.end)}
                </span>
              ) : null}
            </h3>
            <span className="av-key">
              {SERIES.map((series) => (
                <span key={series.key} className={series.className}>
                  <i aria-hidden />
                  {t(series.labelKey)}
                </span>
              ))}
            </span>
          </div>
          {query.isPending ? (
            <div className="av-chart av-chart-wait" aria-hidden>
              <span className="o-ghost" />
            </div>
          ) : query.isError ? (
            <div className="o-chart-empty av-chart-empty">
              {t("ai_visibility.details.trend_unavailable")}
            </div>
          ) : points.length ? (
            <>
              <VisibilityChart points={points} />
              {points.length === 1 ? (
                <p className="av-chart-one">
                  One run in this period. The line starts with the next run.
                </p>
              ) : null}
            </>
          ) : (
            <div className="o-chart-empty av-chart-empty">
              {collecting
                ? t("ai_visibility.details.first_points_appear")
                : t("ai_visibility.details.no_finished_runs_days", { days })}
            </div>
          )}
        </div>
      </div>
      {query.isPending ? (
        <div className="av-models" aria-hidden>
          <div className="o-sub-head">
            <span className="o-ghost" style={{ width: 96 }} />
          </div>
          {[0, 1, 2].map((index) => (
            <div key={index} className="av-models-ghost">
              <span className="o-ghost" style={{ width: 110 }} />
              <span className="o-ghost" />
              <span className="o-ghost" />
            </div>
          ))}
        </div>
      ) : byModel ? (
        <div className="av-models">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {t("ai_visibility.details.by_ai_model")}
            </h3>
            <span className="av-key av-key-sm" aria-hidden>
              {SERIES.map((series) => (
                <span key={series.key} className={series.className}>
                  <i />
                  {series.key === "mention"
                    ? t("brand_lookup.results.mentions_col")
                    : t("ai_visibility.tab_citations")}
                </span>
              ))}
            </span>
          </div>
          <ul
            className="av-models-list"
            aria-label={t("ai_visibility.details.rates_by_ai_model")}
          >
            {byModel.map((row) => (
              <li key={row.engine}>
                <EngineName engine={row.engine} />
                <ModelBar
                  label={t("ai_visibility.brand_mentions")}
                  className="av-s-mention"
                  metric={row.mentions}
                  compared={compared}
                />
                <ModelBar
                  label={t("ai_visibility.owned_citations")}
                  className="av-s-citation"
                  metric={row.citations}
                  compared={compared}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Metric({
  label,
  help,
  value,
  change,
  compared,
}: {
  label: string;
  help: string;
  /** undefined while loading, null when there is nothing to rate. */
  value: number | null | undefined;
  change: AiTrendMetric | undefined;
  compared: boolean;
}) {
  const { t } = useLocale();
  return (
    <div className="o-metric" title={help}>
      <dt>{label}</dt>
      <dd>
        {value === undefined ? (
          <span className="o-ghost av-ghost-v" />
        ) : value === null ? (
          <span className="o-v o-nil">–</span>
        ) : (
          <>
            <span className="o-v">{value}%</span>
            {compared ? (
              <Delta change={change?.change ?? null} />
            ) : (
              <span className="o-u">
                {t("ai_visibility.details.no_earlier_period")}
              </span>
            )}
          </>
        )}
      </dd>
    </div>
  );
}

/** One rate for one AI model: a bar on the 0–100% scale, the value and its change. */
function ModelBar({
  label,
  className,
  metric,
  compared,
}: {
  label: string;
  className: string;
  metric: AiTrendMetric;
  compared: boolean;
}) {
  const { t } = useLocale();
  const value = rate(metric.current);
  return (
    <span
      className={`av-model-bar ${className}`}
      title={`${label}: ${value == null ? t("ai_visibility.details.no_answers_lower") : `${value}%`}`}
    >
      <span className="av-model-track" aria-hidden>
        <i style={cssVars({ "--v": `${value ?? 0}%` })} />
      </span>
      <b>{value == null ? "–" : `${value}%`}</b>
      <span className="av-model-delta">
        {compared ? <Delta change={metric.change} short /> : null}
      </span>
    </span>
  );
}
