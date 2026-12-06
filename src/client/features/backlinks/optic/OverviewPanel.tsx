import { useState, type ReactNode } from "react";
import { InfoIcon } from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/i18n";
import type { ResearchScope } from "@/shared/researchScope";
import { fmtInt, Seg, Favicon } from "@/client/components/optic";
import type { BacklinksOverviewData } from "../backlinksPageTypes";
import { formatRelativeTimestamp } from "../backlinksPageUtils";
import { hostOf } from "./cells";
import {
  GrowthChart,
  monthRange,
  monthYearOf,
  NewLostChart,
  type ChangeGrain,
  type GrowthMetric,
} from "./Charts";
import { getAuthorityHelp } from "./shared";

const GROWTH_LABEL_KEYS: Record<GrowthMetric, string> = {
  referringDomains: "backlinks.optic.growth_referring_domains",
  backlinks: "backlinks.overview.stats.backlinks",
  rank: "backlinks.optic.growth_authority",
};

/**
 * The looked-up site at a glance: how many sites and links point to it, how
 * strong it is, and a year of growth beside the links won and lost each month.
 */
export function OverviewPanel({
  data,
  onLookUpSite,
  onShowBroken,
}: {
  data: BacklinksOverviewData;
  /** Looks up the whole site, for page and subfolder lookups. */
  onLookUpSite: (target: string, scope: ResearchScope) => void;
  /** Opens the top pages with the most broken links first. */
  onShowBroken: () => void;
}) {
  const { locale, t } = useLocale();
  const [metric, setMetric] = useState<GrowthMetric>("referringDomains");
  const [grain, setGrain] = useState<ChangeGrain>("links");
  const { summary, scope } = data;
  // History only exists for a whole host, and only once it has been crawled.
  const wholeSite = scope === "domain" || scope === "subdomains";
  const charts =
    wholeSite && (data.trends.length > 0 || data.newLostTrends.length > 0);
  const host = hostOf(`https://${data.target.replace(/^https?:\/\//, "")}`);
  const range = monthRange(
    data.trends.map((entry) => entry.date),
    locale,
  );
  const latest = data.newLostTrends.at(-1);
  const authorityHelp = getAuthorityHelp(t);

  return (
    <section
      className="o-panel o-overview bl-overview o-thick o-cast"
      data-single={charts ? undefined : ""}
      aria-labelledby="bl-ov-title"
    >
      <div className="o-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <Favicon domain={host} />
            <h2 id="bl-ov-title" title={data.displayTarget}>
              {data.displayTarget}
            </h2>
            <span className="o-tag" title={t(`domain.scopes.${scope}_desc`)}>
              {t(`domain.scopes.${scope}`)}
            </span>
            <span className="o-grow" />
            <span className="o-hint bl-updated">
              {t("backlinks.overview.updated", {
                time: formatRelativeTimestamp(data.fetchedAt),
              })}
            </span>
          </div>
          <dl className="o-metrics">
            <Metric label={t("backlinks.optic.growth_referring_domains")}>
              <span className="o-v">{fmtInt(summary.referringDomains)}</span>
            </Metric>
            <Metric label={t("backlinks.overview.stats.backlinks")}>
              <span className="o-v">{fmtInt(summary.backlinks)}</span>
            </Metric>
            <Metric
              label={
                scope === "exact_url"
                  ? t("backlinks.optic.page_authority")
                  : t("backlinks.optic.domain_authority")
              }
              help={
                summary.rank == null && scope === "subfolder"
                  ? t("backlinks.optic.subfolder_authority_help")
                  : authorityHelp
              }
            >
              <Score value={summary.rank} />
            </Metric>
            <Metric
              label={t("backlinks.optic.link_spam_score")}
              help={t("backlinks.optic.link_spam_score_help")}
            >
              <Score value={summary.backlinksSpamScore} />
            </Metric>
          </dl>
          <dl className="bl-facts">
            <Fact label={t("backlinks.optic.linking_pages")}>
              {fmtInt(summary.referringPages)}
            </Fact>
            <Fact label={t("backlinks.optic.broken_links")}>
              {summary.brokenBacklinks ? (
                <button
                  type="button"
                  className="bl-fact-link"
                  title={t("backlinks.optic.show_broken_title")}
                  onClick={onShowBroken}
                >
                  {fmtInt(summary.brokenBacklinks)}
                </button>
              ) : (
                fmtInt(summary.brokenBacklinks)
              )}
            </Fact>
            <Fact label={t("backlinks.optic.broken_pages")}>
              {fmtInt(summary.brokenPages)}
            </Fact>
            <Fact label={t("backlinks.optic.site_spam_score")}>
              {summary.targetSpamScore == null ? (
                "–"
              ) : (
                <>
                  {Math.round(summary.targetSpamScore)}
                  <span className="bl-of"> {t("backlinks.optic.of_100")}</span>
                </>
              )}
            </Fact>
          </dl>
          {charts ? null : (
            <p className="bl-scope-note" role="note">
              <InfoIcon aria-hidden />
              <span>
                {wholeSite
                  ? t("backlinks.optic.no_history_overview")
                  : t("backlinks.optic.growth_whole_sites_note", {
                      counts:
                        scope === "exact_url"
                          ? t("backlinks.optic.counts_exact_page")
                          : t("backlinks.optic.counts_subfolder"),
                    })}
              </span>
              {wholeSite ? null : (
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={() => onLookUpSite(host, "subdomains")}
                >
                  {t("backlinks.optic.look_up_host", { host })}
                </button>
              )}
            </p>
          )}
        </div>
        {charts ? (
          <div className="o-trend-wrap">
            <div className="o-sub-head">
              <h3 className="o-sub-title">
                {t("backlinks.optic.growth")}
                {range ? <span className="o-hint">{range}</span> : null}
              </h3>
              {data.trends.length > 0 ? (
                <Seg
                  size="sm"
                  label={t("backlinks.optic.growth_of")}
                  value={metric}
                  onChange={setMetric}
                  options={(
                    ["referringDomains", "backlinks", "rank"] as const
                  ).map((value) => ({
                    value,
                    label: t(GROWTH_LABEL_KEYS[value]),
                  }))}
                />
              ) : null}
            </div>
            <GrowthChart
              trends={data.trends}
              metric={metric}
              label={t("backlinks.optic.growth_chart_label", {
                label: t(GROWTH_LABEL_KEYS[metric]),
              })}
            />
          </div>
        ) : null}
      </div>
      {charts ? (
        <div className="o-serp bl-changes">
          <div className="o-sub-head">
            <h3 className="o-sub-title">{t("backlinks.optic.won_and_lost")}</h3>
            {data.newLostTrends.length > 0 ? (
              <Seg
                size="sm"
                label={t("backlinks.optic.count_label")}
                value={grain}
                onChange={setGrain}
                options={[
                  { value: "links", label: t("backlinks.optic.links_label") },
                  {
                    value: "domains",
                    label: t("backlinks.optic.domains_label"),
                  },
                ]}
              />
            ) : null}
          </div>
          {latest ? (
            <p className="bl-latest">
              <span className="o-hint">{monthYearOf(latest.date, locale)}</span>
              <span className="bl-won-text">
                <i className="bl-key bl-won" aria-hidden />+
                {fmtInt(
                  (grain === "links"
                    ? latest.newBacklinks
                    : latest.newReferringDomains) ?? 0,
                )}{" "}
                {t("backlinks.optic.won")}
              </span>
              <span className="bl-lost-text">
                <i className="bl-key bl-lost" aria-hidden />−
                {fmtInt(
                  (grain === "links"
                    ? latest.lostBacklinks
                    : latest.lostReferringDomains) ?? 0,
                )}{" "}
                {t("backlinks.optic.lost_label")}
              </span>
            </p>
          ) : null}
          <NewLostChart rows={data.newLostTrends} grain={grain} />
        </div>
      ) : null}
    </section>
  );
}

function Metric({
  label,
  help,
  children,
}: {
  label: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <div className="o-metric">
      <dt title={help}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** A 0–100 score, with its scale beside it. */
function Score({ value }: { value: number | null }) {
  const { t } = useLocale();
  if (value == null) return <span className="o-v o-nil">–</span>;
  return (
    <>
      <span className="o-v">{Math.round(value)}</span>
      <span className="o-u">{t("backlinks.optic.of_100")}</span>
    </>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="o-tnum">{children}</dd>
    </div>
  );
}
