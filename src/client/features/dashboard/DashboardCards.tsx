import { GoogleSearchConsoleLogo } from "@/client/features/integrations/GoogleProductLogos";
import { startAudit } from "@/serverFunctions/audit";
import { EmptyState } from "@/client/components/EmptyState";
import { QueryError } from "@/client/components/QueryState";
import { Globe, LoaderCircle, ScanSearch } from "lucide-react";
import { CardShell } from "@/client/components/CardShell";
import { Progress } from "@/client/components/ui/progress";
import { Button } from "@/client/components/ui/button";
import { Link } from "@tanstack/react-router";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import { Check } from "lucide-react";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { SeverityBadge } from "@/client/features/audit/shared";
import { AUDIT_ISSUE_TYPES, getIssueDescriptor } from "@/shared/audit-issues";
import { useLocale } from "@/client/lib/i18n";

import {
  formatCount,
  formatCtr,
  formatPosition,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import { getSearchPerformanceReport } from "@/serverFunctions/searchPerformance";
import { DateRangeSelect } from "@/client/features/search-performance/SearchPerformanceSelects";
import {
  cardMetaClass,
  cardTableClass,
  formatDay,
  moreDetailsClass,
} from "@/client/features/dashboard/cardParts";
import {
  MetricRow,
  MetricsSkeleton,
  TrendChart,
} from "@/client/features/dashboard/DashboardMetrics";
import { percentChange } from "@/client/components/MetricsTable";
import type { ChartConfig } from "@/client/components/ui/chart";
import type { SearchPerformanceDateRange } from "@/types/schemas/search-performance";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/client/components/ui/table";
import type { DashboardAuditSummary } from "@/server/features/dashboard/services/DashboardService";
import { AuditStatus } from "@/shared/audit-status";

// Plain string-keyed view of the registry: issue types from the DB are not
// statically guaranteed to be registry keys.
const issueTitles: Record<string, string | undefined> = Object.fromEntries(
  Object.entries(AUDIT_ISSUE_TYPES).map(([key, value]) => [key, value.title]),
);

const gscChartConfig = {
  clicks: { label: "Clicks", color: "var(--chart-1)" },
  impressions: { label: "Impressions", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function GscCard({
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
      <div id="connect-gsc">
        <GoogleConnectionCard provider="gsc" projectId={projectId} prominent />
      </div>
    );
  }

  return (
    <CardShell
      title={t("dashboard.cards.gsc_title")}
      icon={<GoogleSearchConsoleLogo className="size-5" />}
      titleInfo={
        <DateRangeSelect
          value={dateRange}
          onChange={setDateRange}
          triggerClassName="border-transparent bg-transparent pl-2 pr-1.5 font-normal text-muted-foreground hover:bg-foreground/5"
        />
      }
      action={
        <Link
          to="/p/$projectId/search-performance"
          params={{ projectId }}
          search={{ range: dateRange }}
          className={moreDetailsClass}
        >
          {t("dashboard.cards.gsc_view_insights")}
        </Link>
      }
    >
      {reportQuery.isError ? (
        <p className="text-sm text-muted-foreground">
          {t("dashboard.cards.gsc_error")}
        </p>
      ) : !report ? (
        <MetricsSkeleton />
      ) : (
        <div
          className={`flex flex-1 flex-col gap-4 transition-opacity ${reportQuery.isPlaceholderData ? "opacity-50" : ""}`}
        >
          <MetricRow
            metrics={[
              {
                label: t("dashboard.cards.clicks"),
                value: formatCount(report.totals.clicks),
                change: percentChange(
                  report.totals.clicks,
                  report.prevTotals.clicks,
                ),
                dotClass: "bg-chart-1",
              },
              {
                label: t("dashboard.cards.impressions"),
                value: formatCount(report.totals.impressions),
                change: percentChange(
                  report.totals.impressions,
                  report.prevTotals.impressions,
                ),
                dotClass: "bg-chart-2",
              },
              {
                label: t("dashboard.cards.ctr"),
                value: formatCtr(report.totals.ctr),
                change: null,
              },
              {
                label: t("dashboard.cards.avg_position"),
                value: formatPosition(report.totals.position),
                change: null,
              },
            ]}
          />
          {report.totals.impressions > 0 ? (
            <TrendChart config={gscChartConfig} data={report.trend} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("dashboard.cards.no_search_data_period")}
            </p>
          )}
        </div>
      )}
    </CardShell>
  );
}

const siteHealthIcon = <Globe className="size-5" />;

export function AuditHealthCard({
  projectId,
  audit,
  domain,
}: {
  projectId: string;
  audit: DashboardAuditSummary | null;
  domain: string | null;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const scan = useMutation({
    mutationFn: () =>
      startAudit({
        data: {
          projectId,
          startUrl: `https://${domain}`,
          maxPages: 50,
          renderJavaScript: true,
        },
      }),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["dashboardOverview", projectId],
      }),
    meta: { errorToast: false },
  });
  if (!audit)
    return (
      <CardShell title={t("dashboard.cards.site_health")} icon={siteHealthIcon}>
        <EmptyState
          variant="plain"
          icon={ScanSearch}
          title={t("dashboard.cards.find_holding_back")}
          description={t("dashboard.cards.scan_desc")}
          action={
            <>
              {domain ? (
                <Button disabled={scan.isPending} onClick={() => scan.mutate()}>
                  {scan.isPending
                    ? t("dashboard.cards.starting_scan")
                    : t("dashboard.cards.scan_website")}
                </Button>
              ) : (
                <Button
                  nativeButton={false}
                  render={
                    <Link to="/p/$projectId/settings" params={{ projectId }} />
                  }
                >
                  {t("dashboard.cards.add_website")}
                </Button>
              )}
              {scan.isError && (
                <QueryError
                  error={scan.error}
                  fallback={t("dashboard.details.scan_start_failed")}
                />
              )}
            </>
          }
        />
      </CardShell>
    );

  if (audit.status === AuditStatus.Running) {
    const isLighthouse = audit.currentPhase === "lighthouse";
    const isFinalizing = audit.currentPhase === "finalizing";
    const checked = isLighthouse
      ? audit.lighthouseCompleted + audit.lighthouseFailed
      : audit.pagesCrawled;
    const total = isLighthouse ? audit.lighthouseTotal : audit.pagesTotal;
    // A running crawl has at most a partial issue list, and an empty one is
    // not the same as a healthy site, so show progress instead.
    return (
      <CardShell
        title={t("dashboard.cards.site_health")}
        icon={siteHealthIcon}
        action={
          <Link
            to="/p/$projectId/audit"
            params={{ projectId }}
            search={{ auditId: audit.id }}
            className={moreDetailsClass}
          >
            {t("dashboard.cards.view_progress")}
          </Link>
        }
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
          <LoaderCircle className="size-7 animate-spin text-muted-foreground" />
          <h3 className="font-medium">
            {isLighthouse
              ? t("audit.running_lighthouse")
              : isFinalizing
                ? t("dashboard.details.preparing_your_results")
                : audit.currentPhase === "discovery"
                  ? t("dashboard.details.finding_pages_to_scan")
                  : t("dashboard.details.scanning_your_website")}
          </h3>
          {!isFinalizing && (
            <Progress
              className="w-full max-w-xs"
              value={checked}
              max={total || 1}
              aria-label={
                isLighthouse
                  ? t("dashboard.details.lighthouse_checks")
                  : t("audit.stats.pages_crawled")
              }
            />
          )}
          <p className="text-sm text-muted-foreground tabular-nums">
            {isLighthouse
              ? t("dashboard.details.value_of_value_checksvalue", {
                  v1: checked,
                  v2: total,
                  v3:
                    audit.lighthouseFailed > 0
                      ? t("dashboard.details.value_failed", {
                          v1: audit.lighthouseFailed,
                        })
                      : "",
                })
              : isFinalizing
                ? t(
                    "dashboard.details.value_pages_crawled_finishing_your_report",
                    { v1: audit.pagesCrawled },
                  )
                : t("dashboard.details.value_of_up_to_value_pages_crawled", {
                    v1: checked,
                    v2: total,
                  })}
          </p>
        </div>
      </CardShell>
    );
  }

  return (
    <CardShell
      title={t("dashboard.cards.site_health")}
      icon={siteHealthIcon}
      titleInfo={
        audit.status === AuditStatus.Completed ? (
          <span className={cardMetaClass}>
            {audit.pagesCrawled} {t("dashboard.cards.pages_checked")} ·{" "}
            {formatDay(audit.startedAt)}
          </span>
        ) : null
      }
      action={
        <Link
          to="/p/$projectId/audit"
          params={{ projectId }}
          search={{ auditId: audit.id, tab: "issues" }}
          className={moreDetailsClass}
        >
          {t("dashboard.cards.review_issues")}
        </Link>
      }
    >
      {audit.status === AuditStatus.Failed && (
        <p className="mb-4 text-sm text-destructive">
          {t("dashboard.cards.scan_not_finished")}
        </p>
      )}
      {audit.status === AuditStatus.Refused && (
        <p className="mb-4 text-sm text-destructive">
          Your site refused our crawler, so the latest scan couldn’t reach any
          pages.
        </p>
      )}
      {audit.topIssues.length === 0 ? (
        audit.status === AuditStatus.Completed ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Check className="size-4 text-success" />
            {t("dashboard.cards.no_issues_found")}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("dashboard.cards.run_again")}
          </p>
        )
      ) : (
        <Table className={cardTableClass}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("audit.issues")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
              <TableHead className="text-right">
                {t("audit.affected_pages")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {audit.topIssues.map((issue) => (
              <TableRow key={issue.issueType}>
                <TableCell>
                  {getIssueDescriptor(issue.issueType, locale)?.title ??
                    issueTitles[issue.issueType] ??
                    issue.issueType}
                </TableCell>
                <TableCell>
                  <SeverityBadge severity={issue.severity}>
                    {issue.severity === "critical"
                      ? t("audit.critical")
                      : issue.severity === "warning"
                        ? t("audit.warning")
                        : t("audit.info")}
                  </SeverityBadge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {issue.count}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </CardShell>
  );
}
