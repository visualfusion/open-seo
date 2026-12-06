import { useIsMutating, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowClockwiseIcon,
  ShieldWarningIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import {
  CrawlerAccessForm,
  CrawlerAccessSetupHint,
  useCrawlerAccessNeedsSetup,
  crawlerCredentialsQueryKey,
  saveCrawlerCredentialMutationKey,
} from "@/client/features/crawler-access/CrawlerAccessForm";
import { Spinner } from "@/client/components/optic";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import { useRerunAudit } from "@/client/features/audit/results/useRerunAudit";
import { extractHostname } from "@/client/features/audit/shared";
import { Notice } from "@/client/features/audit/display";
import { useLocale } from "@/client/lib/i18n";
import { listCrawlerCredentials } from "@/serverFunctions/crawlerAccess";
import {
  SHOPIFY_CRAWLER_ACCESS_DOC_URL,
  isCrawlerAccessExpired,
} from "@/shared/crawler-access";

/**
 * Shown instead of the generic bot-protection notice when a Shopify
 * storefront blocked the crawl without rate limiting it (429s get
 * ShopifyRateLimitAlert). Shopify's own fix is a crawler-access signature the
 * merchant creates in admin, so the report asks for it first.
 *
 * The setup steps only show while the domain has no usable signature. Once
 * one is saved they collapse to a single line with the re-run button. Where
 * CRAWLER_ACCESS_SECRET is optional (Every App and self-hosts), the notice
 * says to set it first when it isn't: a signature created too early only runs
 * down its expiry.
 */
export function ShopifyCrawlWarning({
  projectId,
  audit,
}: {
  projectId: string;
  audit: AuditResultsData["audit"];
}) {
  const { locale, t } = useLocale();
  const host = extractHostname(audit.startUrl);
  const usedCredentialId = audit.config.crawlerCredentialId;

  const credentialsQuery = useQuery({
    queryKey: crawlerCredentialsQueryKey,
    queryFn: () => listCrawlerCredentials(),
  });
  const canStoreCrawlerAccess = !useCrawlerAccessNeedsSetup(projectId);
  // A recorded credential id names the signature this crawl used, whatever
  // else is stored for the host on another project. If that one has expired
  // since (possibly mid-crawl), expiry is the explanation. Without a recorded
  // id, an expired row for the host is why the crawl went out unsigned.
  const expiredCredential = credentialsQuery.data?.find(
    (credential) =>
      (usedCredentialId
        ? credential.id === usedCredentialId
        : credential.host === host) &&
      isCrawlerAccessExpired(credential.expiresAt),
  );
  // Several projects can hold a live signature for this host; the one this
  // crawl used decides whether the crawl was signed.
  const liveCredentials = (credentialsQuery.data ?? []).filter(
    (credential) =>
      credential.host === host && !isCrawlerAccessExpired(credential.expiresAt),
  );
  const liveCredential =
    liveCredentials.find((credential) => credential.id === usedCredentialId) ??
    liveCredentials[0];
  // A re-run started mid-save would resolve the old signature, or none.
  const isSaving =
    useIsMutating({ mutationKey: saveCrawlerCredentialMutationKey }) > 0;

  const rerunMutation = useRerunAudit({
    projectId,
    audit,
    renderJavaScript: audit.config.renderJavaScript === true,
  });

  const rerunButton = (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      disabled={rerunMutation.isPending || isSaving}
      onClick={() => rerunMutation.mutate()}
    >
      {rerunMutation.isPending ? (
        <Spinner size="xs" />
      ) : (
        <ArrowClockwiseIcon aria-hidden />
      )}
      {t("audit.details.optic.run_again")}
    </button>
  );

  // Until the list loads we can't tell which state applies; don't flash the
  // setup steps at someone who already has a signature.
  if (credentialsQuery.isPending) return null;

  if (liveCredential) {
    const signedAndStillLimited = liveCredential.id === usedCredentialId;
    return signedAndStillLimited ? (
      <Notice
        icon={<ShieldWarningIcon />}
        title={
          t("audit.details.shopify_limited_this_crawl_check_that").split(".")[0]
        }
        actions={rerunButton}
      >
        {t("audit.details.shopify_limited_this_crawl_check_that")}{" "}
        <code>{host}</code>
        {t("audit.details.paste_it_again_in")}{" "}
        <Link
          className="o-link"
          to="/p/$projectId/settings/integrations"
          params={{ projectId }}
        >
          {t("audit.details.optic.project_settings")}
        </Link>
        {t("audit.details.optic.shopify_throttled_after")}
      </Notice>
    ) : (
      <Notice
        tone="ok"
        icon={<ShieldCheckIcon />}
        title={
          <>
            {t("audit.details.crawler_access_is_saved_for")} <code>{host}</code>
          </>
        }
        actions={rerunButton}
      >
        {t("audit.details.re_run_the_audit_with_it").replace(/^\.\s*/, "")}
      </Notice>
    );
  }

  const setupHint = canStoreCrawlerAccess ? null : (
    <p>
      {t("audit.details.a_signature_can_t_crawler_access")}{" "}
      <CrawlerAccessSetupHint />
    </p>
  );

  return (
    <Notice
      icon={<ShieldWarningIcon />}
      title={
        expiredCredential?.expiresAt
          ? t("audit.details.your_shopify_signature_for_has_expired").replace(
              /\.$/,
              "",
            )
          : t("audit.details.shopify_limited_this_crawl").replace(/\.$/, "")
      }
      actions={
        <>
          {rerunButton}
          <a
            className="o-btn o-btn-quiet o-sm"
            href={SHOPIFY_CRAWLER_ACCESS_DOC_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t("audit.details.shopify_s_crawler_access_guide")}
          </a>
        </>
      }
    >
      {expiredCredential?.expiresAt ? (
        <p>
          {t("audit.details.it_ran_out_on")}{" "}
          {new Date(expiredCredential.expiresAt).toLocaleDateString(
            locale === "de" ? "de-DE" : "en-US",
          )}
          {t("audit.details.so_requests_after_that_shopify_limited")}
          {canStoreCrawlerAccess
            ? t("audit.details.optic.shopify_expired_renew")
            : null}
        </p>
      ) : (
        <p>
          {t("audit.details.shopify_rate_limits_crawlers_so_parts")}
          {canStoreCrawlerAccess
            ? t("audit.details.if_you_own_this_about_a")
            : null}
        </p>
      )}
      {setupHint}
      {canStoreCrawlerAccess ? (
        <>
          <ol className="o-steps-list">
            <li>{t("audit.details.in_shopify_admin_go_crawler_access")}</li>
            <li>
              {t("audit.details.pick_the_domain")} <code>{host}</code>{" "}
              {t("audit.details.and_an_expiry_up_to_3_months")}
            </li>
            <li>{t("audit.details.paste_the_two_values_below")}</li>
          </ol>
          <div className="o-crawler-form">
            {/* Keyed by host: the report stays mounted when the audit changes. */}
            <CrawlerAccessForm
              key={host}
              projectId={projectId}
              initialHost={host}
              lockHost
            />
          </div>
        </>
      ) : null}
    </Notice>
  );
}
