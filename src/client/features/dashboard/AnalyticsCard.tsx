import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PlugsIcon, WarningIcon } from "@phosphor-icons/react";
import { percentChange } from "@/client/components/MetricsTable";
import { btnClass, SectionMessage } from "@/client/components/optic";
import { ANALYTICS_PROVIDERS } from "@/client/features/analytics/analyticsProviders";
import {
  formatCount,
  formatCtr,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { useLocale } from "@/client/lib/i18n";
import {
  DashboardMetricFormat,
  type AnalyticsProvider,
} from "@/shared/analytics";
import { getAnalyticsDashboardReport } from "@/serverFunctions/analytics";
import { AnalyticsConnectCard } from "./AnalyticsConnectCard";
import {
  DashPanel,
  Delta,
  Ghost,
  MetaParts,
  PanelError,
  PanelLink,
  Stat,
} from "./parts";
import { TrendLines } from "./TrendLines";

const FORMATTERS: Record<DashboardMetricFormat, (value: number) => string> = {
  [DashboardMetricFormat.Count]: formatCount,
  [DashboardMetricFormat.Percent]: formatCtr,
};

/** A count's change in percent; a rate's in points. */
function metricChange(
  metric: {
    format: DashboardMetricFormat;
    current: number | null;
    previous: number | null;
  },
  t: (key: string) => string,
) {
  const vs = t("analytics.dashboard.vs_previous_28_days");
  if (metric.format === DashboardMetricFormat.Count)
    return (
      <Delta
        change={percentChange(metric.current, metric.previous)}
        label={vs}
      />
    );
  return (
    <Delta
      change={
        metric.current !== null && metric.previous !== null
          ? Math.round((metric.current - metric.previous) * 1000) / 10
          : null
      }
      unit={t("analytics.dashboard.pts_unit")}
      label={vs}
    />
  );
}

/** Organic traffic from the project's active analytics provider over the last 28 days. */
export function AnalyticsCard({
  projectId,
  provider,
}: {
  projectId: string;
  provider: AnalyticsProvider | null;
}) {
  const { t } = useLocale();
  const reportQuery = useQuery({
    queryKey: ["dashboardAnalyticsReport", projectId, provider],
    queryFn: () => getAnalyticsDashboardReport({ data: { projectId } }),
    enabled: provider !== null,
  });
  const report = reportQuery.data;

  // No provider yet: the connect card asks which one and runs its setup.
  if (!provider) return <AnalyticsConnectCard projectId={projectId} />;

  // The active provider can change between the activation and report reads.
  const { name, Logo } =
    ANALYTICS_PROVIDERS[report?.connected ? report.provider : provider];
  const manage = {
    to: "/p/$projectId/settings/integrations",
    params: { projectId },
    hash: "analytics",
  } as const;
  return (
    <DashPanel
      id="traffic"
      title={t("analytics.dashboard.title")}
      icon={<Logo className="size-4" />}
      meta={<MetaParts parts={[name, t("analytics.dashboard.last_28_days")]} />}
      action={
        <PanelLink {...manage}>{t("analytics.dashboard.manage")}</PanelLink>
      }
    >
      {reportQuery.isError ? (
        <PanelError
          title={t("analytics.dashboard.load_error", { name })}
          error={reportQuery.error}
          icon={WarningIcon}
          retrying={reportQuery.isFetching}
          onRetry={() => void reportQuery.refetch()}
        />
      ) : !report ? (
        <div className="o-dash-body" aria-hidden>
          <div className="o-dash-stats">
            {[56, 48, 52, 40].map((width, index) => (
              <div key={index} className="o-stat">
                <Ghost width={72} height={6} />
                <Ghost width={width} height={14} className="o-dash-ghost-v" />
              </div>
            ))}
          </div>
          <div className="o-dash-ghost-chart o-short" />
        </div>
      ) : !report.connected ? (
        // A revoked grant or key, or a property or project it can no longer
        // read: found only when the report runs.
        <SectionMessage
          icon={PlugsIcon}
          tone="warn"
          title={t("analytics.dashboard.connection_lost", { name })}
          actions={
            <Link {...manage} className={btnClass("secondary", "sm")}>
              {t("analytics.dashboard.reconnect")}
            </Link>
          }
        />
      ) : !report.headline ? (
        // A null headline (no report row) and 0 both land here: an empty
        // period would otherwise draw a flat line in an empty box.
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            {t("analytics.dashboard.no_traffic")}
          </div>
        </div>
      ) : (
        <div className="o-dash-body">
          <dl className="o-dash-stats">
            {report.metrics.map((metric) => (
              <Stat
                key={metric.label}
                label={metric.label}
                value={
                  metric.current === null
                    ? "–"
                    : FORMATTERS[metric.format](metric.current)
                }
              >
                {metricChange(metric, t)}
              </Stat>
            ))}
          </dl>
          <TrendLines
            series={[
              {
                key: "value",
                label: report.trendLabel,
                color: "var(--o-dash-c1)",
                format: formatCount,
              },
            ]}
            data={report.trend}
            label={t("analytics.dashboard.trend_label", {
              metric: report.trendLabel.toLowerCase(),
            })}
          />
        </div>
      )}
    </DashPanel>
  );
}
