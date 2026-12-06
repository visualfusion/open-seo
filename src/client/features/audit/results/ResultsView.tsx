import { useMemo } from "react";
import { fmtInt, Seg } from "@/client/components/optic";
import {
  exportIssues,
  exportPages,
  exportPerformance,
} from "@/client/features/audit/results/export";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import { toIssueGroups } from "@/client/features/audit/results/issueData";
import {
  IssuesView,
  PAGE_PREFIX,
} from "@/client/features/audit/results/IssuesView";
import { Notices } from "@/client/features/audit/results/Notices";
import { Overview } from "@/client/features/audit/results/Overview";
import { PagesTable } from "@/client/features/audit/results/PagesTable";
import { PerformanceTable } from "@/client/features/audit/results/PerformanceTable";
import { AuditExportMenu } from "@/client/features/audit/display";
import { useLocale } from "@/client/lib/i18n";

type ResultsTab = "issues" | "pages" | "performance";

/**
 * A finished audit: what matters first (issues by severity, pages, speed),
 * anything that limits the report, then the evidence in three views.
 */
export function ResultsView({
  projectId,
  data,
  tab,
  issue,
  onTabChange,
  onIssueChange,
  stoppedEarly,
}: {
  projectId: string;
  data: AuditResultsData;
  tab: string;
  issue: string | undefined;
  onTabChange: (tab: ResultsTab) => void;
  onIssueChange: (issue: string | undefined) => void;
  /** The audit failed part way; the results cover what it crawled. */
  stoppedEarly: boolean;
}) {
  const { t } = useLocale();
  const { audit, lighthouse } = data;
  const auditRef = useMemo(
    () => ({ projectId, auditId: audit.id }),
    [projectId, audit.id],
  );
  const groups = useMemo(
    () => toIssueGroups(data.issueGroups),
    [data.issueGroups],
  );
  const hasPerformance = lighthouse.length > 0;
  const activeTab: ResultsTab =
    tab === "pages" || (tab === "performance" && hasPerformance)
      ? tab
      : "issues";

  const showPage = (url: string) => {
    onTabChange("issues");
    onIssueChange(PAGE_PREFIX + url);
  };

  return (
    <>
      <Overview data={data} groups={groups} />
      <Notices projectId={projectId} data={data} stoppedEarly={stoppedEarly} />
      <section
        className="o-panel o-results o-thick o-cast o-report"
        aria-label={t("audit.details.optic.audit_results_aria")}
      >
        <header className="o-res-head">
          <Seg
            label={t("audit.details.optic.results_label")}
            value={activeTab}
            onChange={onTabChange}
            options={[
              {
                value: "issues",
                label: (
                  <TabLabel name={t("audit.issues")} count={data.issueCount} />
                ),
              },
              {
                value: "pages",
                label: (
                  <TabLabel name={t("audit.pages")} count={data.pageCount} />
                ),
              },
              ...(hasPerformance
                ? [
                    {
                      value: "performance" as const,
                      label: (
                        <TabLabel
                          name={t("audit.phases.lighthouse")}
                          count={lighthouse.length}
                        />
                      ),
                    },
                  ]
                : []),
            ]}
          />
          <span className="o-grow" />
          <ResultsExport
            tab={activeTab}
            data={data}
            onExport={(format) => {
              if (activeTab === "performance")
                exportPerformance(lighthouse, format);
              else if (activeTab === "issues") exportIssues(auditRef, format);
              else exportPages(auditRef, format);
            }}
          />
        </header>
        {activeTab === "issues" ? (
          <IssuesView
            auditRef={auditRef}
            groups={groups}
            issueCount={data.issueCount}
            pageCount={data.pageCount}
            canonicalHost={data.canonicalHost}
            current={issue}
            onCurrentChange={onIssueChange}
          />
        ) : activeTab === "pages" ? (
          <PagesTable
            auditRef={auditRef}
            canonicalHost={data.canonicalHost}
            totalCount={data.pageCount}
            issueCount={data.issueCount}
            onShowPage={showPage}
          />
        ) : (
          <PerformanceTable
            auditId={audit.id}
            projectId={projectId}
            lighthouse={lighthouse}
            canonicalHost={data.canonicalHost}
          />
        )}
      </section>
    </>
  );
}

function TabLabel({ name, count }: { name: string; count: number }) {
  return (
    <span className="o-tab-l">
      {name}
      <span className="o-tab-n o-tnum">{fmtInt(count)}</span>
    </span>
  );
}

function ResultsExport({
  tab,
  data,
  onExport,
}: {
  tab: ResultsTab;
  data: AuditResultsData;
  onExport: (format: "csv" | "json" | "sheets") => void;
}) {
  const { t } = useLocale();
  const label =
    tab === "issues"
      ? t("audit.details.optic.export_all_issues", {
          count: fmtInt(data.issueCount),
        })
      : tab === "pages"
        ? t("audit.details.optic.export_all_pages", {
            count: fmtInt(data.pageCount),
          })
        : t("audit.details.optic.export_lh_checks", {
            count: fmtInt(data.lighthouse.length),
          });
  const empty =
    tab === "issues"
      ? data.issueCount === 0
      : tab === "pages"
        ? data.pageCount === 0
        : data.lighthouse.length === 0;
  return (
    <AuditExportMenu
      disabled={empty}
      scopes={[{ id: tab, label, actions: ["sheets", "csv", "json"] }]}
      onExport={(format) => onExport(format)}
    />
  );
}
