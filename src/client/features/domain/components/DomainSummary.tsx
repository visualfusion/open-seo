import { WarningIcon, InfoIcon } from "@phosphor-icons/react";
import { CountryFlag } from "@/client/components/CountryFlag";
import { fmtInt, Favicon } from "@/client/components/optic";
import type { DomainOverview } from "@/client/features/domain/hooks/useDomainOverviewQuery";
import { useLocale } from "@/client/lib/i18n";
import { LOCATION_OPTIONS } from "@/shared/keyword-locations";
import type { ResearchScope } from "@/shared/researchScope";
import { SCOPE_ICONS } from "./ScopePicker";

const SCOPE_COVERAGE_KEYS: Record<ResearchScope, string> = {
  subdomains: "domain.optic.scope_coverage_subdomains",
  domain: "domain.optic.scope_coverage_domain",
  subfolder: "domain.optic.scope_coverage_subfolder",
  exact_url: "domain.optic.scope_coverage_exact_url",
};

/**
 * The site in focus: what the lookup covers, in which market, and its two
 * numbers. Domain-wide numbers say so when the tables below are narrower.
 */
export function DomainSummary({
  overview,
  locationCode,
}: {
  overview: DomainOverview;
  locationCode: number;
}) {
  const { t } = useLocale();
  const country = LOCATION_OPTIONS.find((o) => o.code === locationCode);
  const ScopeIcon = SCOPE_ICONS[overview.scope];
  // domain_rank_overview can't be narrowed: its numbers always cover the
  // hostname plus subdomains.
  const domainWide = overview.scope !== "subdomains";

  return (
    <section
      className="o-panel o-thick o-cast o-dom-summary"
      aria-labelledby="dom-title"
    >
      <div className="o-ov-head">
        <Favicon domain={overview.domain} />
        <h2 id="dom-title" title={overview.displayTarget}>
          {overview.displayTarget}
        </h2>
        <span className="o-dom-tags">
          <span
            className="o-tag"
            title={t(`domain.scopes.${overview.scope}_desc`)}
          >
            <ScopeIcon aria-hidden />
            {t(`domain.scopes.${overview.scope}`)}
          </span>
          {country ? (
            <span className="o-tag">
              <CountryFlag locationCode={country.code} />
              {country.label}
            </span>
          ) : null}
        </span>
      </div>
      {overview.hasData ? (
        <>
          <dl className="o-metrics">
            <div className="o-metric">
              <dt>{t("domain.optic.organic_traffic")}</dt>
              <dd>
                <span className="o-v">{fmtInt(overview.organicTraffic)}</span>
                <span className="o-u">{t("domain.optic.visits_a_month")}</span>
              </dd>
            </div>
            <div className="o-metric">
              <dt>{t("domain.organic_keywords")}</dt>
              <dd>
                <span className="o-v">{fmtInt(overview.organicKeywords)}</span>
              </dd>
            </div>
          </dl>
          {domainWide ? (
            <p className="o-dom-note">
              <InfoIcon aria-hidden />
              <span>
                {t("domain.optic.domain_wide_note", {
                  domain: overview.domain,
                  scopeCoverage: t(SCOPE_COVERAGE_KEYS[overview.scope]),
                })}
              </span>
            </p>
          ) : null}
        </>
      ) : (
        <p className="o-notice" role="status">
          <WarningIcon aria-hidden />
          <span>
            {t("domain.optic.not_enough_data_target", {
              target: overview.displayTarget,
              country: country?.label ?? t("domain.optic.this_country"),
            })}
          </span>
        </p>
      )}
    </section>
  );
}
