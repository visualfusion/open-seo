import { useQuery } from "@tanstack/react-query";
import { ChartBarIcon, WarningIcon } from "@phosphor-icons/react";
import { percentChange } from "@/client/components/MetricsTable";
import {
  formatCount,
  formatCtr,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { useLocale } from "@/client/lib/i18n";
import { getUmamiDashboardReport } from "@/serverFunctions/umami";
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

/**
 * Organic traffic from the project's Umami website: search-engine visits
 * over the last 28 complete days against the 28 before.
 */
export function UmamiCard({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const reportQuery = useQuery({
    queryKey: ["dashboardUmamiReport", projectId],
    queryFn: () => getUmamiDashboardReport({ data: { projectId } }),
  });
  const report = reportQuery.data;

  const vs = t("umami.vs_previous_28_days");
  const series = [
    {
      key: "visitors",
      label: t("umami.visitors"),
      color: "var(--o-dash-c1)",
      format: formatCount,
    },
  ];

  return (
    <DashPanel
      id="umami"
      title={t("umami.organic_traffic")}
      icon={<ChartBarIcon className="size-4" aria-hidden />}
      meta={
        <MetaParts
          parts={[
            t("umami.card_title"),
            report?.status === "ok" ? report.websiteName : false,
            t("umami.last_28_days"),
          ]}
        />
      }
      action={
        <PanelLink
          to="/p/$projectId/settings/integrations"
          params={{ projectId }}
          hash="umami"
        >
          {t("umami.manage")}
        </PanelLink>
      }
    >
      {reportQuery.isError ? (
        <PanelError
          title={t("umami.could_not_load")}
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
      ) : report.status === "not_connected" ? (
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            {t("umami.not_connected_desc")}
          </div>
        </div>
      ) : report.status === "error" ? (
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            {report.error.message}
          </div>
        </div>
      ) : !report.totals.visits ? (
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            {t("umami.no_data")}
          </div>
        </div>
      ) : (
        <div className="o-dash-body">
          <dl className="o-dash-stats">
            <Stat
              label={t("umami.visits")}
              value={statValue(report.totals.visits, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.visits,
                  report.prevTotals.visits,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("umami.visitors")}
              value={statValue(report.totals.visitors, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.visitors,
                  report.prevTotals.visitors,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("umami.pageviews")}
              value={statValue(report.totals.pageviews, formatCount)}
            >
              <Delta
                change={percentChange(
                  report.totals.pageviews,
                  report.prevTotals.pageviews,
                )}
                label={vs}
              />
            </Stat>
            <Stat
              label={t("umami.bounce_rate")}
              value={statValue(report.totals.bounceRate, formatCtr)}
              nil={report.totals.bounceRate === null}
            />
          </dl>
          <TrendLines
            series={series}
            data={report.trend}
            label={t("umami.visitors")}
          />
        </div>
      )}
    </DashPanel>
  );
}
