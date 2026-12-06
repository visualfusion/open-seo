import { useState } from "react";
import { cn } from "cn";
import { cssVars, Switch } from "@/client/components/optic";
import { type Locale, useLocale } from "@/client/lib/i18n";
import {
  Delta,
  getMetrics,
  hasValue,
  metricChange,
  type MetricKey,
  type Totals,
} from "./metrics";
import { formatPeriod } from "./chartMath";
import { PerformanceChart } from "./PerformanceChart";
import type { Report } from "./SearchPerformanceColumns";

type Trend = Report["trend"];

/**
 * The four headline numbers against the previous period. Each is also the
 * chart's toggle for its line: the lit ones are glass lozenges, keyed in
 * their line's colour.
 */
function MetricTiles({
  totals,
  prevTotals,
  showPosition,
  active,
  onToggle,
  compact,
}: {
  totals: Totals;
  prevTotals: Totals;
  showPosition: boolean;
  active: MetricKey[];
  onToggle: (key: MetricKey) => void;
  compact: boolean;
}) {
  const { locale, t } = useLocale();
  const metrics = getMetrics(locale).filter(
    (metric) => showPosition || metric.key !== "position",
  );
  return (
    <div
      className={cn("sp-tiles", compact && "sp-compact")}
      role="group"
      aria-label={t("search_performance.optic.metrics_shown_aria")}
      style={cssVars({ "--n": String(metrics.length) })}
    >
      {metrics.map((metric) => {
        const on = active.includes(metric.key);
        const value = totals[metric.key];
        const change = metricChange(metric.key, totals, prevTotals, locale);
        return (
          <button
            key={metric.key}
            type="button"
            className={cn("sp-tile", on && "o-thick o-cast")}
            aria-pressed={on}
            data-on={on ? "" : undefined}
            style={cssVars({ "--c": metric.color })}
            onClick={() => onToggle(metric.key)}
            title={
              on && active.length === 1
                ? undefined
                : on
                  ? t("search_performance.optic.hide_metric_from_chart", {
                      metric: metric.noun,
                    })
                  : t("search_performance.optic.show_metric_in_chart", {
                      metric: metric.noun,
                    })
            }
          >
            <span className="sp-tile-k">
              <i className="sp-key-box" aria-hidden />
              {metric.label}
            </span>
            <span className="sp-tile-v">
              {hasValue(metric.key, totals) ? metric.format(value) : "–"}
            </span>
            <span className="sp-tile-d">
              <Delta change={change} />
              {change ? (
                <span className="sp-tile-was" aria-hidden>
                  {t("search_performance.optic.vs_value", {
                    value: metric.format(prevTotals[metric.key]),
                  })}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function chartTitle(
  active: MetricKey[],
  locale: Locale,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const nouns = getMetrics(locale)
    .filter((metric) => active.includes(metric.key))
    .map((metric) => metric.noun);
  const list =
    nouns.length <= 1
      ? (nouns[0] ?? "")
      : t("search_performance.optic.daily_join_and", {
          head: nouns.slice(0, -1).join(", "),
          last: nouns.at(-1) ?? "",
        });
  return t("search_performance.optic.daily_single", { list });
}

/**
 * Totals and the daily chart for one scope: the whole report on the page, or
 * one query or page in the drawer.
 */
export function Performance({
  totals,
  prevTotals,
  trend,
  prevTrend,
  showPosition,
  initialMetrics = ["clicks"],
  compact = false,
}: {
  totals: Totals;
  prevTotals: Totals;
  trend: Trend;
  prevTrend: Trend;
  /** Discover and Google News report no position. */
  showPosition: boolean;
  initialMetrics?: MetricKey[];
  /** The drawer's narrower version. */
  compact?: boolean;
}) {
  const { locale, t } = useLocale();
  const [picked, setPicked] = useState<MetricKey[]>(initialMetrics);
  const [compare, setCompare] = useState(true);
  // A search type without position drops that line.
  const active = picked.filter((key) => showPosition || key !== "position");
  const metrics = active.length > 0 ? active : (["clicks"] as MetricKey[]);
  const toggle = (key: MetricKey) =>
    setPicked((current) => {
      if (!current.includes(key)) return [...current, key];
      // Keep one line on, or the chart would be empty.
      return metrics.length > 1
        ? current.filter((item) => item !== key)
        : current;
    });

  const first = trend[0]?.date;
  const last = trend.at(-1)?.date;
  const prevFirst = prevTrend[0]?.date;
  const prevLast = prevTrend.at(-1)?.date;
  const noData = totals.impressions === 0 && prevTotals.impressions === 0;

  return (
    <>
      <MetricTiles
        totals={totals}
        prevTotals={prevTotals}
        showPosition={showPosition}
        active={metrics}
        onToggle={toggle}
        compact={compact}
      />
      <div className="sp-chart-wrap">
        <div className="sp-chart-head">
          <h3 className="o-sub-title">{chartTitle(metrics, locale, t)}</h3>
          {compare && !noData && first && last && prevFirst && prevLast ? (
            <span className="sp-legend" aria-hidden>
              <span>
                <i className="sp-swatch" />
                {formatPeriod(first, last, locale)}
              </span>
              <span>
                <i className="sp-swatch sp-dashed" />
                {formatPeriod(prevFirst, prevLast, locale)}
              </span>
            </span>
          ) : null}
          <span className="o-grow" />
          {noData ? null : (
            <label className="sp-compare">
              <span>{t("search_performance.optic.previous_period")}</span>
              <Switch checked={compare} onCheckedChange={setCompare} />
            </label>
          )}
        </div>
        {noData ? (
          <div
            className="sp-chart-empty"
            style={{ height: compact ? 180 : 220 }}
          >
            <b>{t("search_performance.optic.no_chart_data")}</b>
            <span>{t("search_performance.optic.no_chart_data_desc")}</span>
          </div>
        ) : (
          <PerformanceChart
            trend={trend}
            prevTrend={prevTrend}
            metrics={metrics}
            compare={compare}
            label={chartTitle(metrics, locale, t)}
            height={compact ? 180 : 220}
          />
        )}
      </div>
    </>
  );
}
