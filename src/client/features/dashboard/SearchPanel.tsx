import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { WarningIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Seg, fmtInt } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { GoogleSearchConsoleLogo } from "@/client/features/integrations/GoogleProductLogos";
import {
  formatCount,
  formatCtr,
  formatPosition,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { percentChange } from "@/client/components/MetricsTable";
import { getSearchPerformanceReport } from "@/serverFunctions/searchPerformance";
import { getDashboardEmergingQueries } from "@/serverFunctions/dashboard";
import type { SearchPerformanceDateRange } from "@/types/schemas/search-performance";
import {
  DashPanel,
  Delta,
  Freshness,
  Ghost,
  InfoTip,
  PanelError,
  PanelLink,
  Stat,
} from "./parts";
import { Legend, TrendLines } from "./TrendLines";

export function SearchPanel({
  projectId,
  connected,
  siteUrl,
}: {
  projectId: string;
  connected: boolean;
  siteUrl: string | null;
}) {
  const { t } = useLocale();
  const [dateRange, setDateRange] =
    useState<SearchPerformanceDateRange>("last_28_days");
  const ranges: { value: SearchPerformanceDateRange; label: string }[] = [
    { value: "last_7_days", label: t("dashboard.details.range_7d") },
    { value: "last_28_days", label: t("dashboard.details.range_28d") },
    { value: "last_3_months", label: t("dashboard.details.range_3m") },
  ];
  const series = [
    {
      key: "clicks",
      label: t("dashboard.cards.clicks"),
      color: "var(--o-dash-c1)",
      format: formatCount,
    },
    {
      key: "impressions",
      label: t("dashboard.cards.impressions"),
      color: "var(--o-dash-c2)",
      format: formatCount,
    },
  ];
  const reportQuery = useQuery({
    queryKey: ["dashboardGscReport", projectId, siteUrl, dateRange],
    queryFn: () =>
      getSearchPerformanceReport({ data: { projectId, dateRange } }),
    enabled: connected,
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  });
  const report = reportQuery.data;

  // Not connected (or a dead grant discovered by the report call): the
  // connection card sells and runs the whole flow itself.
  if (!connected || (report && !report.connected)) {
    return (
      <div id="connect-gsc" className="o-dash-connect">
        <GoogleConnectionCard provider="gsc" projectId={projectId} prominent />
      </div>
    );
  }

  const vs = t("dashboard.details.vs_previous_period", {
    period:
      ranges.find((range) => range.value === dateRange)?.label ??
      t("dashboard.details.period_fallback"),
  });

  return (
    <DashPanel
      id="search"
      wide
      title={t("dashboard.details.google_search")}
      icon={<GoogleSearchConsoleLogo className="size-4" />}
      action={
        <>
          <Seg
            size="sm"
            label={t("dashboard.details.date_range")}
            value={dateRange}
            onChange={setDateRange}
            options={ranges}
          />
          <PanelLink
            to="/p/$projectId/search-performance"
            params={{ projectId }}
            search={{ range: dateRange }}
          >
            {t("dashboard.details.gsc_insights")}
          </PanelLink>
        </>
      }
    >
      <div className="o-dash-split">
        <div className="o-dash-main">
          {reportQuery.isError && !report ? (
            <PanelError
              title={t("dashboard.cards.gsc_error")}
              error={reportQuery.error}
              icon={WarningIcon}
              retrying={reportQuery.isFetching}
              onRetry={() => void reportQuery.refetch()}
            />
          ) : !report ? (
            <SearchGhost />
          ) : (
            <div
              className={cn(
                "o-dash-body",
                reportQuery.isPlaceholderData && "o-dash-refetch",
              )}
              aria-busy={reportQuery.isPlaceholderData || undefined}
            >
              <dl className="o-dash-stats">
                <Stat
                  label={t("dashboard.cards.clicks")}
                  value={formatCount(report.totals.clicks)}
                >
                  <Delta
                    change={percentChange(
                      report.totals.clicks,
                      report.prevTotals.clicks,
                    )}
                    label={vs}
                  />
                </Stat>
                <Stat
                  label={t("dashboard.cards.impressions")}
                  value={formatCount(report.totals.impressions)}
                >
                  <Delta
                    change={percentChange(
                      report.totals.impressions,
                      report.prevTotals.impressions,
                    )}
                    label={vs}
                  />
                </Stat>
                <Stat
                  label={t("dashboard.cards.ctr")}
                  value={formatCtr(report.totals.ctr)}
                >
                  <Delta
                    change={
                      report.prevTotals.impressions > 0
                        ? round1(
                            (report.totals.ctr - report.prevTotals.ctr) * 100,
                          )
                        : null
                    }
                    unit={t("dashboard.details.unit_pts")}
                    label={vs}
                  />
                </Stat>
                <Stat
                  label={t("dashboard.cards.avg_position")}
                  value={
                    report.totals.impressions > 0
                      ? formatPosition(report.totals.position)
                      : "–"
                  }
                  nil={report.totals.impressions === 0}
                >
                  <Delta
                    change={
                      report.totals.impressions > 0 &&
                      report.prevTotals.impressions > 0
                        ? round1(
                            report.totals.position - report.prevTotals.position,
                          )
                        : null
                    }
                    unit=""
                    lowerIsBetter
                    label={vs}
                  />
                </Stat>
              </dl>
              <div className="o-dash-chart-head">
                <h3 className="o-sub-title">{t("dashboard.details.daily")}</h3>
                <Legend series={series} />
              </div>
              {report.totals.impressions > 0 ? (
                <TrendLines
                  series={series}
                  data={report.trend}
                  label={t("dashboard.details.daily_gsc_chart_label")}
                />
              ) : (
                <div className="o-dash-chart-empty">
                  {t("dashboard.cards.no_search_data_period")}
                </div>
              )}
            </div>
          )}
        </div>
        <NewQueries projectId={projectId} siteUrl={siteUrl} />
      </div>
    </DashPanel>
  );
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

/** Searches seen this week that weren't in the four weeks before. */
function NewQueries({
  projectId,
  siteUrl,
}: {
  projectId: string;
  siteUrl: string | null;
}) {
  const { t } = useLocale();
  const query = useQuery({
    queryKey: ["dashboardEmergingQueries", projectId, siteUrl],
    queryFn: () => getDashboardEmergingQueries({ data: { projectId } }),
    staleTime: 10 * 60_000,
    retry: false,
  });
  const data = query.data;
  const rows = data?.value.rows ?? [];

  return (
    <aside className="o-dash-side" aria-labelledby="new-queries-title">
      <div className="o-sub-head">
        <h3 className="o-sub-title o-dash-side-title" id="new-queries-title">
          {t("dashboard.details.new_this_week")}
          {rows.length ? (
            <span className="o-count o-tnum">{fmtInt(rows.length)}</span>
          ) : null}
        </h3>
        <InfoTip label={t("dashboard.cards.new_keywords_about")}>
          <p>{t("dashboard.cards.new_keywords_desc")}</p>
          <p>{t("dashboard.cards.new_keywords_detail")}</p>
        </InfoTip>
      </div>
      {query.isPending ? (
        <ul className="o-dash-list" aria-hidden>
          {[70, 52, 64, 44, 58].map((width, index) => (
            <li key={index}>
              <Ghost width={`${width}%`} />
              <Ghost width={36} className="o-dash-n" />
              <Ghost width={24} className="o-dash-n" />
            </li>
          ))}
        </ul>
      ) : query.isError ? (
        <PanelError
          title={t("dashboard.details.could_not_load_new_keywords")}
          error={query.error}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : rows.length === 0 ? (
        <div className="o-msg o-compact o-dash-fill">
          <span className="o-ic">
            <MagnifyingGlassIcon aria-hidden />
          </span>
          <h3>
            {data?.value.hasSearchData
              ? t("dashboard.cards.no_new_keywords")
              : t("dashboard.cards.no_search_data")}
          </h3>
          {data?.value.hasSearchData ? null : (
            <p>{t("dashboard.details.google_no_search_yet")}</p>
          )}
        </div>
      ) : (
        <>
          <div className="o-dash-list-head" aria-hidden>
            <span>{t("dashboard.cards.keyword")}</span>
            <span>{t("dashboard.details.impr_short")}</span>
            <span>{t("dashboard.cards.clicks")}</span>
          </div>
          <ul className="o-dash-list">
            {rows.slice(0, 6).map((row) => (
              <li key={row.query}>
                <span className="o-dash-kw" title={row.query}>
                  {row.query}
                </span>
                <span className="o-tnum o-dash-n">
                  {fmtInt(row.impressions)}
                </span>
                <span className="o-tnum o-dash-n">{fmtInt(row.clicks)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {data ? <Freshness {...data} /> : null}
      <div className="o-dash-side-foot">
        <PanelLink
          to="/p/$projectId"
          params={{ projectId }}
          search={{ tab: "keywords" }}
          aria-label={t("dashboard.details.view_all_new_keywords")}
        >
          {rows.length > 6
            ? t("dashboard.details.all_new_keywords", {
                count: fmtInt(rows.length),
              })
            : t("dashboard.details.all_keywords")}
        </PanelLink>
      </div>
    </aside>
  );
}

function SearchGhost() {
  return (
    <div className="o-dash-body" aria-hidden>
      <div className="o-dash-stats">
        {[64, 72, 52, 44].map((width, index) => (
          <div key={index} className="o-stat">
            <Ghost width={72} height={6} />
            <Ghost width={width} height={14} className="o-dash-ghost-v" />
          </div>
        ))}
      </div>
      <div className="o-dash-chart-head">
        <Ghost width={48} />
      </div>
      <div className="o-dash-ghost-chart" />
    </div>
  );
}
