import { useQuery } from "@tanstack/react-query";
import { WarningIcon } from "@phosphor-icons/react";
import { percentChange } from "@/client/components/MetricsTable";
import { GoogleAnalyticsLogo } from "@/client/features/integrations/GoogleProductLogos";
import {
  formatCount,
  formatCtr,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { getGa4DashboardReport } from "@/serverFunctions/ga4";
import { useLocale } from "@/client/lib/i18n";
import { Ga4ConnectCard } from "./Ga4ConnectCard";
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

function statValue(value: number | null, format: (value: number) => string) {
  return value === null ? "–" : format(value);
}

/** Organic traffic from Google Analytics over the last 28 days. */
export function Ga4Card({
  projectId,
  connected,
}: {
  projectId: string;
  connected: boolean;
}) {
  const { t } = useLocale();
  const series = [
    {
      key: "sessions",
      label: t("dashboard.details.sessions"),
      color: "var(--o-dash-c1)",
      format: formatCount,
    },
  ];
  const reportQuery = useQuery({
    queryKey: ["dashboardGa4Report", projectId],
    queryFn: () => getGa4DashboardReport({ data: { projectId } }),
    enabled: connected,
  });
  const report = reportQuery.data;

  // Not connected (or a dead grant discovered by the report call): the
  // connection card sells and runs the whole flow itself.
  if (!connected || (report && !report.connected)) {
    return <Ga4ConnectCard projectId={projectId} connected={connected} />;
  }

  const vs = t("dashboard.details.vs_previous_28_days");
  return (
    <DashPanel
      id="traffic"
      title={t("dashboard.details.organic_traffic")}
      icon={<GoogleAnalyticsLogo className="size-4" />}
      meta={
        <MetaParts
          parts={[
            t("dashboard.details.google_analytics"),
            t("dashboard.details.last_28_days_lower"),
          ]}
        />
      }
      action={
        <PanelLink
          to="/p/$projectId/settings"
          params={{ projectId }}
          hash="google-analytics"
        >
          {t("dashboard.details.manage")}
        </PanelLink>
      }
    >
      {reportQuery.isError ? (
        <PanelError
          title={t("dashboard.details.couldn_t_load_google_again_shortly")}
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
      ) : !report.totals.sessions ? (
        // Null sessions (no report row) and 0 both land here: a zero-session
        // period would otherwise draw a flat line in an empty box.
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            {t("dashboard.details.no_organic_search_traffic_28_days")}
          </div>
        </div>
      ) : (
        <div className="o-dash-body">
          <dl className="o-dash-stats">
            <Stat
              label={t("dashboard.details.sessions")}
              value={statValue(report.totals.sessions, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.sessions,
                  report.prevTotals.sessions,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("dashboard.details.active_users")}
              value={statValue(report.totals.activeUsers, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.activeUsers,
                  report.prevTotals.activeUsers,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("integrations.dashboard_ext.ga4_card.engagement_rate")}
              value={statValue(report.totals.engagementRate, formatCtr)}
            >
              <Delta
                change={
                  report.totals.engagementRate !== null &&
                  report.prevTotals.engagementRate !== null &&
                  report.prevTotals.sessions
                    ? Math.round(
                        (report.totals.engagementRate -
                          report.prevTotals.engagementRate) *
                          1000,
                      ) / 10
                    : null
                }
                unit={t("dashboard.details.unit_pts")}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("integrations.dashboard_ext.ga4_card.key_events")}
              value={statValue(report.totals.keyEvents, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.keyEvents,
                  report.prevTotals.keyEvents,
                )}
                label={vs}
              />
            </Stat>
          </dl>
          <TrendLines
            series={series}
            data={report.trend}
            label={t("dashboard.details.daily_organic_sessions")}
          />
        </div>
      )}
    </DashPanel>
  );
}
