import { MetricsTable } from "@/client/components/MetricsTable";
import { Fragment, useMemo, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import {
  exportIssues,
  exportPages,
  exportPerformance,
} from "@/client/features/audit/results/export";
import type {
  AuditLighthouseRow,
  AuditResultsData,
} from "@/client/features/audit/results/types";
import { isLighthouseFailure } from "@/client/features/audit/results/AuditResultsTableFilterLogic";
import {
  IssuesView,
  resolveIssueSeverity,
} from "@/client/features/audit/results/IssuesView";
import { PagesTable } from "@/client/features/audit/results/PagesTable";
import { ShopifyCrawlWarning } from "@/client/features/audit/results/ShopifyCrawlWarning";
import { ShopifyRateLimitAlert } from "@/client/features/audit/results/ShopifyRateLimitAlert";
import { RenderingWarnings } from "@/client/features/audit/results/RenderingWarnings";
import { PerformanceTable } from "@/client/features/audit/results/ResultsTables";
import {
  BotProtectionAdvice,
  SCORE_TEXT_CLASS,
  scoreTone,
  SeverityBadge,
} from "@/client/features/audit/shared";
import { ExportMenu } from "@/client/components/ExportMenu";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/client/components/ui/alert";
import { DataTableTabs } from "@/client/components/table/DataTableToolbar";
import { TabsTrigger } from "@/client/components/ui/tabs";
import { useLocale } from "@/client/lib/i18n";
import { AuditStatus } from "@/shared/audit-status";

type ResultsTab = "issues" | "pages" | "performance";

export function ResultsView({
  projectId,
  data,
  onTabChange,
  tab,
}: {
  projectId: string;
  data: AuditResultsData;
  tab: string;
  onTabChange: (tab: ResultsTab) => void;
}) {
  const { t } = useLocale();
  const { audit, lighthouse, issueGroups } = data;
  const auditRef = { projectId, auditId: audit.id };
  const crawlStopped = issueGroups.some(
    (group) => group.issueType === "crawl-rate-limited",
  );
  const hasPerformanceTab = lighthouse.length > 0;
  const activeTab =
    tab === "performance" && !hasPerformanceTab ? "issues" : tab;
  const lighthouseSummary = useLighthouseSummary(lighthouse);
  const blockedCount = data.fetchClassCounts.blocked;
  const rateLimitedCount = data.fetchClassCounts.rate_limited;

  // Shopify stores get their own notices instead of the generic advice: one
  // for pages it rate limited, and the signature setup for a crawl it only
  // blocked.
  const isShopify = audit.config.sitePlatform === "shopify";
  const shopifyRateLimited = isShopify && rateLimitedCount > 0;
  const shopifyBlocked = isShopify && !shopifyRateLimited && blockedCount > 0;
  const shopifyNotice = shopifyRateLimited || shopifyBlocked;

  const tabs = (
    <ResultsHeader
      issueCount={data.issueCount}
      pageCount={data.pageCount}
      lighthouseCount={lighthouse.length}
      hasPerformanceTab={hasPerformanceTab}
      activeTab={activeTab}
      onTabChange={onTabChange}
      onExport={(format) => {
        if (activeTab === "performance") {
          exportPerformance(lighthouse, format);
          return;
        }
        if (activeTab === "issues") {
          exportIssues(auditRef, format);
          return;
        }
        exportPages(auditRef, format);
      }}
    />
  );

  const crawlerLink = (
    <a
      className="underline underline-offset-4"
      href="https://openseo.so/docs/crawler"
      target="_blank"
      rel="noreferrer"
    >
      {t("audit.crawler_link_text")}
    </a>
  );
  const rateLimitedAdviceParts = t("audit.rate_limited_advice", {
    crawler: "___CRAWLER___",
  }).split("___CRAWLER___");
  const excludePaths = audit.config.excludePaths ?? [];

  return (
    <>
      {excludePaths.length > 0 && (
        <p className="text-sm text-muted-foreground">
          This audit skipped pages matching{" "}
          {excludePaths.map((path, index) => (
            <Fragment key={path}>
              {index > 0 && ", "}
              <code>{path}</code>
            </Fragment>
          ))}
          . The orphan page check didn't run, because links from skipped pages
          aren't known.
        </p>
      )}

      {shopifyRateLimited && (
        <ShopifyRateLimitAlert
          projectId={projectId}
          audit={audit}
          rateLimitedCount={rateLimitedCount}
        />
      )}

      {shopifyBlocked && (
        <ShopifyCrawlWarning projectId={projectId} audit={audit} />
      )}

      {!shopifyNotice && blockedCount > 0 && (
        <Alert variant="warning">
          <ShieldAlert />
          <AlertTitle>
            {audit.status === AuditStatus.Refused && rateLimitedCount === 0
              ? t("audit.bot_blocked_site_title")
              : t("audit.bot_blocked_pages_title", {
                  count: String(blockedCount),
                  pages:
                    blockedCount === 1
                      ? t("audit.page_singular")
                      : t("audit.page_plural"),
                })}
          </AlertTitle>
          <AlertDescription>
            <BotProtectionAdvice
              projectId={projectId}
              rendered={audit.config.renderJavaScript === true}
            />
          </AlertDescription>
        </Alert>
      )}

      {!shopifyNotice && (rateLimitedCount > 0 || crawlStopped) && (
        <Alert variant="warning">
          <ShieldAlert />
          <AlertTitle>
            {crawlStopped
              ? t("audit.rate_limited_stopped_title")
              : t("audit.rate_limited_pages_title", {
                  count: String(rateLimitedCount),
                  pages:
                    rateLimitedCount === 1
                      ? t("audit.page_singular")
                      : t("audit.page_plural"),
                })}
          </AlertTitle>
          <AlertDescription>
            {crawlStopped
              ? t("audit.rate_limited_stopped_desc")
              : t("audit.rate_limited_pages_desc")}
            {rateLimitedAdviceParts[0]}
            {crawlerLink}
            {rateLimitedAdviceParts[1] || null}
          </AlertDescription>
        </Alert>
      )}

      <RenderingWarnings data={data} />

      <StatsStrip
        pagesCrawled={audit.pagesCrawled}
        issueCount={data.issueCount}
        issueGroups={issueGroups}
        totalLighthouse={lighthouse.length}
        averageResponseMs={data.averageResponseMs}
        lighthouseSummary={lighthouseSummary}
      />

      {activeTab === "issues" && (
        <IssuesView auditRef={auditRef} issueGroups={issueGroups} tabs={tabs} />
      )}
      {activeTab === "pages" && (
        <PagesTable
          auditRef={auditRef}
          canonicalHost={data.canonicalHost}
          totalCount={data.pageCount}
          tabs={tabs}
        />
      )}
      {activeTab === "performance" && (
        <PerformanceTable
          auditId={audit.id}
          projectId={projectId}
          lighthouse={lighthouse}
          tabs={tabs}
        />
      )}
    </>
  );
}

function useLighthouseSummary(lighthouse: AuditLighthouseRow[]) {
  return useMemo(() => {
    const failed = lighthouse.filter((row) => isLighthouseFailure(row)).length;
    const successful = lighthouse.filter((row) => !isLighthouseFailure(row));
    const averageScore = (
      key: "performanceScore" | "seoScore" | "accessibilityScore",
    ) => {
      const values = successful
        .map((row) => row[key])
        .filter((value): value is number => value != null);
      if (values.length === 0) return null;
      const total = values.reduce((sum, value) => sum + value, 0);
      return Math.round(total / values.length);
    };

    return {
      failed,
      avgPerformance: averageScore("performanceScore"),
      avgSeo: averageScore("seoScore"),
      avgAccessibility: averageScore("accessibilityScore"),
    };
  }, [lighthouse]);
}

function ResultsHeader({
  issueCount,
  pageCount,
  lighthouseCount,
  hasPerformanceTab,
  activeTab,
  onTabChange,
  onExport,
}: {
  issueCount: number;
  pageCount: number;
  lighthouseCount: number;
  hasPerformanceTab: boolean;
  activeTab: string;
  onTabChange: (tab: ResultsTab) => void;
  onExport: (format: "csv" | "json" | "sheets") => void;
}) {
  const { t } = useLocale();
  const tabs: Array<{ tab: ResultsTab; label: string }> = [
    {
      tab: "issues",
      label: t("audit.tabs.issues", { count: String(issueCount) }),
    },
    {
      tab: "pages",
      label: t("audit.tabs.pages", { count: String(pageCount) }),
    },
    ...(hasPerformanceTab
      ? [
          {
            tab: "performance" as const,
            label: t("audit.tabs.performance", {
              count: String(lighthouseCount),
            }),
          },
        ]
      : []),
  ];

  return (
    <DataTableTabs
      value={activeTab}
      onValueChange={(value) => {
        const next = tabs.find((item) => item.tab === value);
        if (next) onTabChange(next.tab);
      }}
      actions={
        <ExportMenu actions={["sheets", "csv", "json"]} onExport={onExport} />
      }
    >
      {tabs.map(({ label, tab }) => (
        <TabsTrigger key={tab} value={tab}>
          {label}
        </TabsTrigger>
      ))}
    </DataTableTabs>
  );
}
interface StatItem {
  label: string;
  value: string;
  valueClass?: string;
  sub?: ReactNode;
}

function StatsStrip({
  pagesCrawled,
  issueCount,
  issueGroups,
  totalLighthouse,
  averageResponseMs,
  lighthouseSummary,
}: {
  pagesCrawled: number;
  issueCount: number;
  issueGroups: AuditResultsData["issueGroups"];
  totalLighthouse: number;
  averageResponseMs: number;
  lighthouseSummary: {
    failed: number;
    avgPerformance: number | null;
    avgSeo: number | null;
    avgAccessibility: number | null;
  };
}) {
  const { t } = useLocale();
  const severityCounts = useMemo(() => {
    const counts = { critical: 0, warning: 0, info: 0 };
    for (const group of issueGroups) {
      counts[resolveIssueSeverity(group)] += group.count;
    }
    return counts;
  }, [issueGroups]);

  const items: StatItem[] = [
    { label: t("audit.stats.pages_crawled"), value: String(pagesCrawled) },
    {
      label: t("audit.stats.issues_found"),
      value: String(issueCount),
      valueClass: issueCount === 0 ? "text-success" : "",
      sub: issueCount > 0 && (
        <span className="flex flex-wrap items-center gap-1">
          {(["critical", "warning", "info"] as const).map((severity) =>
            severityCounts[severity] > 0 ? (
              <SeverityBadge
                key={severity}
                severity={severity}
                title={severity}
              >
                {severity === "critical"
                  ? t("audit.critical")
                  : severity === "warning"
                    ? t("audit.warning")
                    : t("audit.info")}{" "}
                {severityCounts[severity]}
              </SeverityBadge>
            ) : null,
          )}
        </span>
      ),
    },
    {
      label: t("audit.stats.avg_response_time"),
      value: `${averageResponseMs}ms`,
    },
  ];

  if (totalLighthouse > 0) {
    items.push(
      {
        label: t("audit.stats.lighthouse_tests"),
        value: String(totalLighthouse),
      },
      {
        label: t("audit.stats.lighthouse_performance"),
        value:
          lighthouseSummary.avgPerformance == null
            ? "-"
            : String(lighthouseSummary.avgPerformance),
        valueClass: scoreClass(lighthouseSummary.avgPerformance),
      },
      {
        label: t("audit.stats.lighthouse_seo"),
        value:
          lighthouseSummary.avgSeo == null
            ? "-"
            : String(lighthouseSummary.avgSeo),
        valueClass: scoreClass(lighthouseSummary.avgSeo),
      },
      {
        label: t("audit.stats.lighthouse_accessibility"),
        value:
          lighthouseSummary.avgAccessibility == null
            ? "-"
            : String(lighthouseSummary.avgAccessibility),
        valueClass: scoreClass(lighthouseSummary.avgAccessibility),
      },
      {
        label: t("audit.stats.lighthouse_failures"),
        value: String(lighthouseSummary.failed),
        valueClass:
          lighthouseSummary.failed > 0 ? "text-destructive" : "text-success",
      },
    );
  }

  return (
    <div className="w-full max-w-xl rounded-lg border border-border bg-card p-3">
      <MetricsTable
        rows={items.map((item) => ({
          label: (
            <div className="flex flex-wrap items-center gap-2">
              {item.label}
              {item.sub || null}
            </div>
          ),
          value: <span className={item.valueClass}>{item.value}</span>,
        }))}
      />
    </div>
  );
}

function scoreClass(score: number | null) {
  const tone = scoreTone(score);
  return tone ? SCORE_TEXT_CLASS[tone] : "";
}
