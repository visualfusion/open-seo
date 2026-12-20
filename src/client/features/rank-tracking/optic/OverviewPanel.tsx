import { formatNextCheck } from "../scheduleTime";
import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { WarningIcon, ClockIcon, TrendUpIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import { CountryFlag } from "@/client/components/CountryFlag";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import { useLocale } from "@/client/lib/i18n";
import { getRankConfigTrend } from "@/serverFunctions/rank-tracking";
import { SERP_LANGUAGE_OPTIONS } from "@/shared/keyword-locations";
import type {
  RankTrackingConfig,
  RankTrackingRow,
} from "@/types/schemas/rank-tracking";
import {
  BucketLegend,
  DistributionChart,
  type DistributionPoint,
} from "./DistributionChart";
import {
  formatDevicesLabel,
  formatScheduleLabel,
  marketLabel,
  signed,
  summarize,
  type Device,
} from "./positions";
import { MoversColumn } from "./Movers";

const RANGE_OPTIONS = [
  { value: 30, labelKey: "ranks.details.days_30" },
  { value: 90, labelKey: "ranks.details.days_90" },
  { value: 730, labelKey: "common.all" },
] as const;

/**
 * The tracker at a glance: where its keywords rank now and what changed, how
 * the spread of positions moved over time, and the biggest moves to look at.
 */
export function OverviewPanel({
  config,
  projectId,
  rows,
  device,
  since,
  costUsd,
  hasHistory,
  queued,
  onOpenKeyword,
}: {
  config: RankTrackingConfig;
  projectId: string;
  rows: RankTrackingRow[];
  device: Device;
  /** "last week": read as "since last week". */
  since: string;
  costUsd: number | undefined;
  /** At least two checks on this device. */
  hasHistory: boolean;
  /** The scheduled check is past its time and hasn't started. */
  queued: boolean;
  onOpenKeyword: (row: RankTrackingRow) => void;
}) {
  const { t } = useLocale();
  const summary = useMemo(() => summarize(rows, device), [rows, device]);
  const depth = config.serpDepth;
  // With one check there is nothing to compare: the previous position is the
  // same check, so every keyword would read as "no change".
  const compared = hasHistory && summary.compared > 0;

  return (
    <section
      className="o-panel o-overview o-thick o-cast rt-overview"
      aria-labelledby="rt-domain-title"
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="rt-domain-title" title={config.domain}>
              {config.domain}
            </h2>
          </div>
          <TrackerMeta config={config} costUsd={costUsd} />
          {summary.checked === 0 ? (
            <p className="rt-first-check">
              <ClockIcon aria-hidden />
              <span>
                {queued
                  ? t("ranks.details.no_positions_queued")
                  : config.scheduleInterval !== "manual" && config.nextCheckAt
                    ? t("ranks.details.no_positions_due", {
                        time: formatNextCheck(config.nextCheckAt),
                      })
                    : `${t("ranks.details.no_positions_yet")}.`}
              </span>
            </p>
          ) : (
            <dl className="o-metrics rt-metrics">
              <Metric
                label={t("ranks.overview.top_3")}
                value={summary.top3}
                change={compared ? summary.top3 - summary.prevTop3 : null}
                since={since}
              />
              <Metric
                label={t("ranks.details.top_10")}
                value={summary.top10}
                change={compared ? summary.top10 - summary.prevTop10 : null}
                since={since}
              />
              <Metric
                label={t("ranks.details.in_top_depth", { depth })}
                value={summary.ranking}
                of={summary.checked}
                change={compared ? summary.ranking - summary.prevRanking : null}
                since={since}
              />
              <div className="o-metric">
                <dt>{t("ranks.details.moved_since", { since })}</dt>
                <dd>
                  {compared ? (
                    <span className="rt-moved">
                      <span
                        data-dir="up"
                        data-zero={
                          summary.up + summary.entered === 0 ? "" : undefined
                        }
                        title={t("ranks.details.moved_up_title", {
                          up: summary.up,
                          entered: summary.entered,
                        })}
                      >
                        ↑ {summary.up + summary.entered}
                      </span>
                      <span
                        data-dir="down"
                        data-zero={
                          summary.down + summary.lost === 0 ? "" : undefined
                        }
                        title={t("ranks.details.moved_down_title", {
                          down: summary.down,
                          lost: summary.lost,
                        })}
                      >
                        ↓ {summary.down + summary.lost}
                      </span>
                    </span>
                  ) : (
                    <span className="o-v o-nil">–</span>
                  )}
                </dd>
              </div>
            </dl>
          )}
        </div>
        <TrendSection
          projectId={projectId}
          configId={config.id}
          device={device}
        />
      </div>
      <MoversColumn
        rows={rows}
        device={device}
        depth={depth}
        since={since}
        hasChecks={summary.checked > 0}
        compared={compared}
        onOpenKeyword={onOpenKeyword}
      />
    </section>
  );
}

function TrackerMeta({
  config,
  costUsd,
}: {
  config: RankTrackingConfig;
  costUsd: number | undefined;
}) {
  const { locale, t } = useLocale();
  const market = marketLabel(config);
  const language =
    SERP_LANGUAGE_OPTIONS.find((option) => option.code === config.languageCode)
      ?.label ?? config.languageCode;
  const items: ReactNode[] = [
    <span
      key="market"
      className="rt-meta-market"
      title={config.locationName ?? undefined}
    >
      <CountryFlag locationCode={config.locationCode} className="o-flag" />
      {market}
    </span>,
    <span key="language">{language}</span>,
    <span
      key="devices"
      title={
        config.devices === "desktop" ? undefined : t("ranks.mobile_tooltip")
      }
    >
      {formatDevicesLabel(config.devices, locale)}
    </span>,
    <span key="schedule">
      {config.scheduleInterval === "manual"
        ? t("ranks.details.checked_by_hand")
        : t("ranks.details.schedule_checks", {
            schedule: formatScheduleLabel(config.scheduleInterval, locale),
          })}
    </span>,
    <span key="depth">
      {t("ranks.details.top_n_results", { depth: config.serpDepth })}
    </span>,
  ];
  if (costUsd != null && costUsd > 0) {
    items.push(
      <span key="cost">
        {t("ranks.details.up_to_cost_per_check", { cost: costUsd.toFixed(2) })}
      </span>,
    );
  }
  return <p className="rt-meta">{items}</p>;
}

function Metric({
  label,
  value,
  of,
  change,
  since,
}: {
  label: string;
  value: number;
  of?: number;
  change: number | null;
  since: string;
}) {
  const { t } = useLocale();
  return (
    <div className="o-metric">
      <dt>{label}</dt>
      <dd>
        <span className="o-v">{value}</span>
        {of != null ? (
          <span className="o-u">{t("ranks.details.of_n", { of })}</span>
        ) : null}
        {change != null ? (
          <span
            className="rt-delta"
            data-dir={change > 0 ? "up" : change < 0 ? "down" : "same"}
            title={
              change === 0
                ? t("ranks.details.no_change_since", { since })
                : t("ranks.details.signed_since", {
                    signed: signed(change),
                    since,
                  })
            }
          >
            {change === 0 ? "±0" : signed(change)}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

function TrendSection({
  projectId,
  configId,
  device,
}: {
  projectId: string;
  configId: string;
  device: Device;
}) {
  const { locale, t } = useLocale();
  const ranges = useMemo(
    () =>
      RANGE_OPTIONS.map((option) => ({
        value: option.value,
        label: t(option.labelKey),
      })),
    [t],
  );
  const [sinceDays, setSinceDays] = useState(730);
  const trendQuery = useQuery({
    queryKey: ["rankConfigTrend", projectId, configId, device, sinceDays],
    queryFn: () =>
      getRankConfigTrend({ data: { projectId, configId, device, sinceDays } }),
  });
  const points = useMemo<DistributionPoint[]>(
    () =>
      (trendQuery.data ?? []).map((point) => ({
        checkedAt: parseDbTimestamp(point.checkedAt).getTime(),
        top3: point.top3,
        top4to10: point.top4to10,
        top11to20: point.top11to20,
        notRanking: point.notRanking,
        notChecked: point.notChecked,
      })),
    [trendQuery.data],
  );
  const first = points[0];
  const last = points.at(-1);
  const dateLocale = locale === "de" ? "de-DE" : "en-US";

  return (
    <div className="o-trend-wrap">
      <div className="o-sub-head">
        <h3 className="o-sub-title">
          {t("ranks.details.position_over_time")}
          {points.length > 1 && first && last ? (
            <span className="o-hint">
              {points.length === 1
                ? t("ranks.details.checks_count_one")
                : t("ranks.details.checks_count_many", {
                    count: points.length,
                  })}{" "}
              ·{" "}
              {new Date(first.checkedAt).toLocaleDateString(dateLocale, {
                month: "short",
                day: "numeric",
              })}{" "}
              –{" "}
              {new Date(last.checkedAt).toLocaleDateString(dateLocale, {
                month: "short",
                day: "numeric",
              })}
            </span>
          ) : null}
        </h3>
        <Seg
          size="sm"
          label={t("ranks.details.time_range")}
          value={sinceDays}
          onChange={setSinceDays}
          options={ranges}
        />
      </div>
      <BucketLegend />
      {trendQuery.isPending ? (
        <div className="rt-dist rt-dist-ghost" aria-busy>
          <div className="rt-dist-plot">
            {Array.from({ length: 12 }, (_, index) => (
              <div key={index} className="rt-dist-col">
                <span
                  className="o-ghost rt-dist-bar"
                  style={{ height: "88%" }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : trendQuery.isError ? (
        <div className="o-chart-empty rt-chart-msg" role="alert">
          <span>
            <WarningIcon aria-hidden />
            {t("ranks.details.couldnt_load_history")}{" "}
            <button
              type="button"
              className="rt-link"
              onClick={() => void trendQuery.refetch()}
            >
              {t("ui.error_boundary.try_again")}
            </button>
          </span>
        </div>
      ) : points.length <= 1 ? (
        <div className="o-chart-empty rt-chart-msg">
          <span>
            <TrendUpIcon aria-hidden />
            {points.length === 0
              ? sinceDays < 730
                ? t("ranks.details.no_checks_in_range")
                : t("ranks.details.chart_starts_first_check")
              : t("ranks.details.one_check_chart_line")}
          </span>
        </div>
      ) : (
        <DistributionChart
          points={points}
          label={t("ranks.details.distribution_label")}
        />
      )}
    </div>
  );
}
