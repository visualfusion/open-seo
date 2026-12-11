import { Fragment, useMemo, type ReactNode } from "react";
import { cssVars, fmtInt } from "@/client/components/optic";
import type {
  AuditLighthouseRow,
  AuditResultsData,
} from "@/client/features/audit/results/types";
import { isLighthouseFailure } from "@/client/features/audit/results/AuditResultsTableFilterLogic";
import {
  severityCounts,
  type IssueGroup,
} from "@/client/features/audit/results/issueData";
import {
  fmtDuration,
  fmtMs,
  getBandWord,
  getSeverityLabel,
  scoreBand,
  SEVERITIES,
  SEVERITY_META,
} from "@/client/features/audit/display";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import { useLocale } from "@/client/lib/i18n";

/* ═══════════════ Overview ═══════════════ */

function useLighthouseAverages(lighthouse: AuditLighthouseRow[]) {
  return useMemo(() => {
    const ok = lighthouse.filter((row) => !isLighthouseFailure(row));
    const average = (
      key: "performanceScore" | "seoScore" | "accessibilityScore",
    ) => {
      const values = ok
        .map((row) => row[key])
        .filter((value): value is number => value != null);
      if (values.length === 0) return null;
      return Math.round(
        values.reduce((sum, value) => sum + value, 0) / values.length,
      );
    };
    return {
      checks: lighthouse.length,
      failed: lighthouse.length - ok.length,
      performance: average("performanceScore"),
      accessibility: average("accessibilityScore"),
      seo: average("seoScore"),
    };
  }, [lighthouse]);
}

function ScoreMetric({
  label,
  score,
}: {
  label: string;
  score: number | null;
}) {
  const { locale } = useLocale();
  const band = scoreBand(score);
  return (
    <div className="o-metric">
      <dt>{label}</dt>
      <dd>
        <span className={score == null ? "o-v o-nil" : "o-v"}>
          {score ?? "–"}
        </span>
        {band ? (
          <span className="o-band-word" data-band={band}>
            {getBandWord(band, locale)}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

export function Overview({
  data,
  groups,
}: {
  data: AuditResultsData;
  groups: IssueGroup[];
}) {
  const { t } = useLocale();
  const { audit } = data;
  const counts = severityCounts(groups);
  const lighthouse = useLighthouseAverages(data.lighthouse);
  const took =
    audit.completedAt != null
      ? parseDbTimestamp(audit.completedAt).getTime() -
        parseDbTimestamp(audit.startedAt).getTime()
      : null;
  const pathPrefix = audit.config.pathPrefix;
  const excludePaths = audit.config.excludePaths ?? [];
  const orphanSkipped = Boolean(pathPrefix) || excludePaths.length > 0;
  const facts: ReactNode[] = [
    <span key="url" className="o-ov-url" title={audit.startUrl}>
      {audit.startUrl}
    </span>,
    pathPrefix ? (
      <span key="scope">
        {t("audit.details.optic.fact_subfolder")} <code>{pathPrefix}/</code>
      </span>
    ) : null,
    t("audit.details.optic.fact_page_limit", {
      count: fmtInt(audit.config.maxPages),
    }),
    took != null && took > 0
      ? t("audit.details.optic.fact_took", { duration: fmtDuration(took) })
      : null,
    audit.config.renderJavaScript
      ? t("audit.details.optic.fact_js_rendered")
      : null,
    lighthouse.checks > 0 ? (
      <span key="lh">
        {t("audit.details.optic.fact_lh_avg", {
          count: fmtInt(lighthouse.checks - lighthouse.failed),
        })}
        {lighthouse.failed > 0 ? (
          <span className="o-bad-text">
            {t("audit.details.optic.fact_lh_failed", {
              count: fmtInt(lighthouse.failed),
            })}
          </span>
        ) : null}
      </span>
    ) : null,
    excludePaths.length > 0 ? (
      <span key="skip">
        {t("audit.details.optic.fact_skipped_before")}
        {excludePaths.map((path, index) => (
          <Fragment key={path}>
            {index > 0 ? ", " : null}
            <code>{path}</code>
          </Fragment>
        ))}
        {t("audit.details.optic.fact_skipped_after")}
      </span>
    ) : null,
    orphanSkipped ? t("audit.details.optic.fact_orphan_skipped") : null,
  ].filter(Boolean);

  return (
    <section
      className="o-panel o-thick o-cast o-audit-ov"
      aria-label={t("audit.details.optic.summary_aria")}
    >
      <div className="o-ov-row">
        <dl className="o-metrics">
          <div className="o-metric">
            <dt>{t("audit.issues")}</dt>
            <dd>
              <span className="o-v">{fmtInt(data.issueCount)}</span>
              <span className="o-u">
                {t(
                  data.pageCount === 1
                    ? "audit.details.optic.on_crawled_one"
                    : "audit.details.optic.on_crawled_many",
                  { count: fmtInt(data.pageCount) },
                )}
              </span>
            </dd>
          </div>
          <div className="o-metric">
            <dt>{t("audit.details.optic.avg_response")}</dt>
            <dd>
              <span className="o-v">
                {data.pageCount > 0 ? fmtMs(data.averageResponseMs) : "–"}
              </span>
            </dd>
          </div>
          {lighthouse.checks > 0 ? (
            <>
              <ScoreMetric
                label={t("lighthouse.details.performance")}
                score={lighthouse.performance}
              />
              <ScoreMetric
                label={t("audit.filters.seo")}
                score={lighthouse.seo}
              />
              <ScoreMetric
                label={t("lighthouse.details.accessibility")}
                score={lighthouse.accessibility}
              />
            </>
          ) : null}
        </dl>
      </div>
      <SeverityMix counts={counts} total={data.issueCount} />
      <p className="o-ov-foot">
        <span className="o-ov-facts">
          {facts.map((fact, index) => (
            <span key={index} className="o-ov-fact">
              {fact}
            </span>
          ))}
        </span>
      </p>
    </section>
  );
}

/** One bar split by severity, and a legend that always names all three. */
function SeverityMix({
  counts,
  total,
}: {
  counts: Record<"critical" | "warning" | "info", number>;
  total: number;
}) {
  const { locale } = useLocale();
  return (
    <div className="o-mix">
      <div className="o-mix-bar" aria-hidden>
        {total === 0 ? (
          <i className="o-mix-none" />
        ) : (
          SEVERITIES.map((severity) =>
            counts[severity] > 0 ? (
              <i
                key={severity}
                style={{
                  ...cssVars({ "--c": SEVERITY_META[severity].color }),
                  flexGrow: counts[severity],
                }}
              />
            ) : null,
          )
        )}
      </div>
      <ul className="o-mix-legend">
        {SEVERITIES.map((severity) => (
          <li
            key={severity}
            data-zero={counts[severity] === 0 ? "" : undefined}
            style={cssVars({ "--c": SEVERITY_META[severity].color })}
          >
            <i className="o-dot" aria-hidden />
            <b className="o-tnum">{fmtInt(counts[severity])}</b>
            {getSeverityLabel(
              severity,
              counts[severity] !== 1,
              locale,
            ).toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  );
}
