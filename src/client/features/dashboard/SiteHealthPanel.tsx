import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  WarningIcon,
  CheckCircleIcon,
  GlobeIcon,
  ScanIcon,
} from "@phosphor-icons/react";
import { AuditStatus } from "@/shared/audit-status";
import { AUDIT_ISSUE_TYPES } from "@/shared/audit-issues";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { cssVars, fmtInt, Spinner } from "@/client/components/optic";
import { startAudit } from "@/serverFunctions/audit";
import type { DashboardAuditSummary } from "@/server/features/dashboard/services/DashboardService";
import {
  DashPanel,
  formatDay,
  MetaParts,
  PanelError,
  PanelLink,
} from "./parts";

// Plain string-keyed view of the registry: issue types from the DB are not
// statically guaranteed to be registry keys.
const issueTitles: Record<string, string | undefined> = Object.fromEntries(
  Object.entries(AUDIT_ISSUE_TYPES).map(([key, value]) => [key, value.title]),
);

const SEVERITY = {
  critical: {
    labelKey: "dashboard.details.severity_critical",
    color: "var(--o-bad)",
  },
  warning: {
    labelKey: "dashboard.details.severity_warning",
    color: "var(--o-warn)",
  },
  info: { labelKey: "dashboard.details.severity_info", color: "var(--o-info)" },
} as const;

const icon = <GlobeIcon className="o-dash-src-ic" aria-hidden />;

/**
 * The latest site audit: its worst issues and how many pages each touches,
 * live progress while a scan runs, or the button that starts the first one.
 */
export function SiteHealthPanel({
  projectId,
  domain,
  audit,
  error,
  retrying,
  onRetry,
}: {
  projectId: string;
  domain: string | null;
  audit: DashboardAuditSummary | null;
  /** The overview failed to load; shown in place of the audit. */
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  const { t } = useLocale();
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

  if (error && !audit)
    return (
      <DashPanel
        id="health"
        title={t("dashboard.cards.site_health")}
        icon={icon}
      >
        <PanelError
          title={t("dashboard.details.health_failed")}
          error={error}
          icon={WarningIcon}
          retrying={retrying}
          onRetry={onRetry}
        />
      </DashPanel>
    );

  if (!audit)
    return (
      <DashPanel
        id="health"
        title={t("dashboard.cards.site_health")}
        icon={icon}
      >
        <div className="o-msg o-dash-fill">
          <span className="o-ic">
            <ScanIcon aria-hidden />
          </span>
          <h3>{t("dashboard.cards.find_holding_back")}</h3>
          <p>{t("dashboard.cards.scan_desc")}</p>
          {scan.isError ? (
            <p className="o-dash-error" role="alert">
              {getStandardErrorMessage(
                scan.error,
                t("dashboard.details.scan_start_failed"),
              )}
            </p>
          ) : null}
          <div className="o-actions">
            {domain ? (
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                disabled={scan.isPending}
                onClick={() => scan.mutate()}
              >
                {scan.isPending ? <Spinner size="xs" /> : null}
                {scan.isPending
                  ? t("dashboard.cards.starting_scan")
                  : t("dashboard.cards.scan_website")}
              </button>
            ) : (
              <Link
                to="/p/$projectId/settings"
                params={{ projectId }}
                className="o-btn o-btn-secondary o-sm"
              >
                {t("dashboard.cards.add_website")}
              </Link>
            )}
          </div>
        </div>
      </DashPanel>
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
      <DashPanel
        id="health"
        title={t("dashboard.cards.site_health")}
        icon={icon}
        meta={t("dashboard.details.started_day", {
          day: formatDay(audit.startedAt),
        })}
        action={
          <PanelLink
            to="/p/$projectId/audit"
            params={{ projectId }}
            search={{ auditId: audit.id }}
          >
            {t("dashboard.cards.view_progress")}
          </PanelLink>
        }
      >
        <div className="o-dash-body o-dash-progress" role="status">
          <div className="o-dash-progress-head">
            <Spinner />
            <b>
              {isLighthouse
                ? t("dashboard.details.running_lighthouse_checks")
                : isFinalizing
                  ? t("dashboard.details.preparing_your_results")
                  : audit.currentPhase === "discovery"
                    ? t("dashboard.details.finding_pages_to_scan")
                    : t("dashboard.details.scanning_your_website")}
            </b>
          </div>
          {!isFinalizing ? (
            <div
              className="o-dash-bar"
              role="progressbar"
              aria-label={
                isLighthouse
                  ? t("dashboard.details.lighthouse_checks")
                  : t("dashboard.details.pages_crawled")
              }
              aria-valuemin={0}
              aria-valuemax={total || 1}
              aria-valuenow={checked}
            >
              <i
                style={{
                  width: `${Math.min(100, (checked / (total || 1)) * 100)}%`,
                }}
              />
            </div>
          ) : null}
          <p className="o-dash-quiet o-tnum">
            {isLighthouse
              ? t("dashboard.details.value_of_value_checksvalue", {
                  v1: fmtInt(checked),
                  v2: fmtInt(total),
                  v3:
                    audit.lighthouseFailed > 0
                      ? t("dashboard.details.value_failed", {
                          v1: fmtInt(audit.lighthouseFailed),
                        })
                      : "",
                })
              : isFinalizing
                ? t(
                    "dashboard.details.value_pages_crawled_finishing_your_report",
                    { v1: fmtInt(audit.pagesCrawled) },
                  )
                : t("dashboard.details.value_of_up_to_value_pages_crawled", {
                    v1: fmtInt(checked),
                    v2: fmtInt(total),
                  })}
          </p>
        </div>
      </DashPanel>
    );
  }

  const failed = audit.status === AuditStatus.Failed;
  const refused = audit.status === AuditStatus.Refused;
  const completed = audit.status === AuditStatus.Completed;
  return (
    <DashPanel
      id="health"
      title={t("dashboard.cards.site_health")}
      icon={icon}
      meta={
        <MetaParts
          parts={[
            `${fmtInt(audit.pagesCrawled)} ${audit.pagesCrawled === 1 ? t("dashboard.details.page_one") : t("dashboard.details.page_many")}`,
            t("dashboard.details.scanned_day", {
              day: formatDay(audit.startedAt),
            }),
          ]}
        />
      }
      action={
        <PanelLink
          to="/p/$projectId/audit"
          params={{ projectId }}
          search={{ auditId: audit.id, tab: "issues" }}
        >
          {t("dashboard.cards.review_issues")}
        </PanelLink>
      }
    >
      <div className="o-dash-body">
        {failed || refused ? (
          <p className="o-error-strip o-dash-inline-strip" role="status">
            <WarningIcon aria-hidden />
            <span>
              {refused
                ? t("dashboard.details.crawler_refused")
                : t("dashboard.cards.scan_not_finished")}
            </span>
          </p>
        ) : null}
        {audit.topIssues.length === 0 ? (
          completed ? (
            <p className="o-dash-healthy">
              <CheckCircleIcon aria-hidden />
              {t("dashboard.cards.no_issues_found")}
            </p>
          ) : (
            <p className="o-dash-quiet">{t("dashboard.cards.run_again")}</p>
          )
        ) : (
          <>
            <div className="o-dash-chart-head">
              <h3 className="o-sub-title">
                {t("dashboard.details.top_issues")}
              </h3>
              <span className="o-hint">
                {t("dashboard.details.pages_affected")}
              </span>
            </div>
            <ul className="o-dash-list o-dash-issues">
              {audit.topIssues.map((issue) => {
                const severityLabel = t(SEVERITY[issue.severity].labelKey);
                return (
                  <li key={issue.issueType}>
                    <span className="o-dash-sev" title={severityLabel}>
                      <i
                        className="o-dot"
                        style={cssVars({
                          "--c": SEVERITY[issue.severity].color,
                        })}
                      />
                      <span className="o-sr">{severityLabel}: </span>
                    </span>
                    <span className="o-dash-kw">
                      {issueTitles[issue.issueType] ?? issue.issueType}
                    </span>
                    <span className="o-tnum o-dash-n">
                      {fmtInt(issue.count)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </DashPanel>
  );
}
