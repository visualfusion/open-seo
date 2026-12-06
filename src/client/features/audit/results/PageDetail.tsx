import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CaretRightIcon,
  CheckCircleIcon,
  ArrowSquareOutIcon,
} from "@phosphor-icons/react";
import { fmtInt, SectionMessage } from "@/client/components/optic";
import { getIssueDescriptor } from "@/shared/audit-issues";
import { getAuditPages } from "@/serverFunctions/audit";
import {
  describeIssue,
  displayPath,
  fetchIssueRows,
  resolveIssueSeverity,
  usePagesWithIssues,
  type AuditRef,
  type IssueGroup,
  type PageIssues,
} from "@/client/features/audit/results/issueData";
import { Linked } from "@/client/features/audit/results/IssueDetail";
import {
  ISSUE_PROMPT_PAGES,
  isCrawlStop,
  issuePrompt,
} from "@/client/features/audit/results/fixPrompt";
import { CopyPromptButton } from "@/client/features/audit/results/CopyPromptButton";
import {
  fmtMs,
  HttpCode,
  SeverityLabel,
} from "@/client/features/audit/display";
import { useLocale } from "@/client/lib/i18n";

export function PageDetailSlot({
  auditRef,
  groups,
  issueCount,
  pageCount,
  canonicalHost,
  currentUrl,
  onShowIssue,
}: {
  auditRef: AuditRef;
  groups: IssueGroup[];
  issueCount: number;
  pageCount: number;
  canonicalHost: string;
  currentUrl: string | null;
  onShowIssue: (issueType: string) => void;
}) {
  const { t } = useLocale();
  const { query, pages, tooMany } = usePagesWithIssues(auditRef, issueCount);
  if (tooMany || query.isError) return null;
  if (!pages) return <DetailGhost />;
  const page =
    (currentUrl ? pages.find((item) => item.url === currentUrl) : null) ??
    (currentUrl ? null : pages[0]);
  if (!page) {
    return (
      <SectionMessage
        icon={CheckCircleIcon}
        title={t("audit.details.optic.no_issues_on_page")}
        compact
      >
        {currentUrl
          ? t("audit.details.optic.passed_every_check", {
              path: displayPath(currentUrl, canonicalHost),
            })
          : null}
      </SectionMessage>
    );
  }
  return (
    <PageDetail
      key={page.url}
      auditRef={auditRef}
      groups={groups}
      pageCount={pageCount}
      page={page}
      canonicalHost={canonicalHost}
      onShowIssue={onShowIssue}
    />
  );
}

function DetailGhost() {
  return (
    <div className="o-idetail" aria-hidden>
      <span className="o-ghost" style={{ width: 120 }} />
      <span
        className="o-ghost"
        style={{ width: "48%", height: 14, marginTop: 16 }}
      />
      <span className="o-ghost" style={{ width: "82%", marginTop: 20 }} />
      <span className="o-ghost" style={{ width: "74%", marginTop: 10 }} />
    </div>
  );
}

/** The crawled facts for one page, found by its URL. */
function usePageFacts(auditRef: AuditRef, url: string) {
  return useQuery({
    queryKey: ["audit-page", auditRef, url],
    staleTime: Infinity,
    queryFn: async () => {
      let path = url;
      try {
        const parsed = new URL(url);
        path = parsed.pathname + parsed.search;
      } catch {
        // Not a URL: search for it as typed.
      }
      const result = await getAuditPages({
        data: {
          ...auditRef,
          query: path.length > 1 ? path.slice(0, 200) : url.slice(0, 200),
          page: 1,
          pageSize: 50,
        },
      });
      return result.rows.find((row) => row.url === url) ?? null;
    },
  });
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="o-fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function PageDetail({
  auditRef,
  groups,
  pageCount,
  page,
  canonicalHost,
  onShowIssue,
}: {
  auditRef: AuditRef;
  groups: IssueGroup[];
  pageCount: number;
  page: PageIssues;
  canonicalHost: string;
  onShowIssue: (issueType: string) => void;
}) {
  const { locale, t } = useLocale();
  const facts = usePageFacts(auditRef, page.url).data;
  // The prompt covers every page with the issue: a fix at the source (a
  // template, a layout) fixes them together.
  const buildPrompt = (group: IssueGroup) => async () =>
    issuePrompt(
      { ...auditRef, canonicalHost, pageCount },
      group,
      await fetchIssueRows(auditRef, group.issueType, ISSUE_PROMPT_PAGES),
    );
  return (
    <article className="o-idetail" aria-labelledby="page-title">
      <header className="o-idetail-head">
        <div className="o-idetail-meta">
          <span>{t("audit.details.optic.page_singular_cap")}</span>
          <span className="o-tnum">
            {t(
              page.issues.length === 1
                ? "audit.details.optic.issue_count_one"
                : "audit.details.optic.issue_count_many",
              { count: fmtInt(page.issues.length) },
            )}
          </span>
        </div>
        <h3 id="page-title" className="o-page-title" title={page.url}>
          {displayPath(page.url, canonicalHost)}
        </h3>
        <a
          className="o-btn o-btn-secondary o-sm o-open"
          href={page.url}
          target="_blank"
          rel="noreferrer"
        >
          <ArrowSquareOutIcon aria-hidden />
          {t("lighthouse.details.open_page")}
        </a>
      </header>
      {facts ? (
        <>
          {facts.title ? <p className="o-page-name">{facts.title}</p> : null}
          <dl className="o-facts">
            <Fact label={t("audit.details.optic.fact_status")}>
              <HttpCode
                code={facts.statusCode}
                failed={facts.fetchClass === "error"}
              />
            </Fact>
            <Fact label={t("audit.columns.words")}>
              {fmtInt(facts.wordCount)}
            </Fact>
            <Fact label={t("audit.details.optic.fact_response")}>
              {fmtMs(facts.responseTimeMs)}
            </Fact>
            <Fact label={t("audit.details.optic.fact_h1_headings")}>
              {fmtInt(facts.h1Count)}
            </Fact>
            <Fact label={t("audit.columns.images")}>
              {facts.imagesMissingAlt > 0
                ? t("audit.details.optic.fact_missing_alt", {
                    missing: fmtInt(facts.imagesMissingAlt),
                    total: fmtInt(facts.imagesTotal),
                  })
                : fmtInt(facts.imagesTotal)}
            </Fact>
            <Fact label={t("audit.details.optic.fact_internal_links")}>
              {fmtInt(facts.internalLinkCount)}
            </Fact>
            <Fact label={t("audit.details.optic.fact_indexable")}>
              {facts.isIndexable ? t("audit.yes") : t("audit.details.optic.no")}
            </Fact>
            <Fact label={t("audit.details.optic.fact_in_sitemap")}>
              {facts.inSitemap ? t("audit.yes") : t("audit.details.optic.no")}
            </Fact>
          </dl>
        </>
      ) : (
        <div className="o-facts-ghost" aria-hidden>
          <span className="o-ghost" style={{ width: "60%" }} />
        </div>
      )}

      <section className="o-affected" aria-labelledby="page-issues-title">
        <div className="o-sub-head">
          <h4 className="o-sub-title" id="page-issues-title">
            {t("audit.details.optic.issues_on_this_page")}
            <span className="o-count o-tnum">{fmtInt(page.issues.length)}</span>
          </h4>
        </div>
        <ul className="o-pissues">
          {page.issues.map((issue) => {
            const descriptor = getIssueDescriptor(issue.issueType);
            const group = isCrawlStop(issue.issueType)
              ? undefined
              : groups.find((item) => item.issueType === issue.issueType);
            const detail = describeIssue(
              issue.issueType,
              issue.detailsJson,
              canonicalHost,
              locale,
            );
            return (
              <li key={issue.id}>
                <div className="o-pissue-head">
                  <SeverityLabel severity={resolveIssueSeverity(issue)}>
                    <button
                      type="button"
                      className="o-pissue-t"
                      title={t("audit.details.optic.see_every_page_with_issue")}
                      onClick={() => onShowIssue(issue.issueType)}
                    >
                      {descriptor?.title ?? issue.issueType}
                    </button>
                  </SeverityLabel>
                  {group ? (
                    <CopyPromptButton
                      variant="quiet"
                      className="o-pissue-copy"
                      build={buildPrompt(group)}
                      ariaLabel={t("audit.details.optic.copy_prompt_aria", {
                        title: group.title,
                      })}
                      title={t(
                        group.count === 1
                          ? "audit.details.optic.copy_page_issue_prompt_one"
                          : "audit.details.optic.copy_page_issue_prompt_many",
                        {
                          count: group.count.toLocaleString(
                            locale === "de" ? "de-DE" : "en-US",
                          ),
                        },
                      )}
                    />
                  ) : null}
                </div>
                {detail ? <p className="o-url-detail">{detail}</p> : null}
                {descriptor?.howToFix ? (
                  <details className="o-howto">
                    <summary>
                      <CaretRightIcon aria-hidden />
                      {t("audit.how_to_fix")}
                    </summary>
                    <p>
                      <Linked text={descriptor.howToFix} />
                    </p>
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
