import type { ReactNode } from "react";
import {
  FileCodeIcon,
  ShieldWarningIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { fmtInt } from "@/client/components/optic";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import { ShopifyCrawlWarning } from "@/client/features/audit/results/ShopifyCrawlWarning";
import { ShopifyRateLimitAlert } from "@/client/features/audit/results/ShopifyRateLimitAlert";
import { BotProtectionAdvice } from "@/client/features/audit/shared";
import { Notice } from "@/client/features/audit/display";
import { useLocale } from "@/client/lib/i18n";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { AuditStatus } from "@/shared/audit-status";

/* ═══════════════ Notices ═══════════════ */

export function Notices({
  projectId,
  data,
  stoppedEarly,
}: {
  projectId: string;
  data: AuditResultsData;
  stoppedEarly: boolean;
}) {
  const { t } = useLocale();
  const { audit, issueGroups } = data;
  const blockedCount = data.fetchClassCounts.blocked;
  const rateLimitedCount = data.fetchClassCounts.rate_limited;
  const unreadCount = data.fetchClassCounts.error;
  const rendered = audit.config.renderJavaScript === true;
  const crawlStopped = issueGroups.some(
    (group) => group.issueType === "crawl-rate-limited",
  );
  const hasShells = issueGroups.some(
    (group) => group.issueType === "javascript-rendering-suspected",
  );
  // Shopify stores get their own notices instead of the generic advice.
  const isShopify = audit.config.sitePlatform === "shopify";
  const shopifyRateLimited = isShopify && rateLimitedCount > 0;
  const shopifyBlocked = isShopify && !shopifyRateLimited && blockedCount > 0;
  const shopifyNotice = shopifyRateLimited || shopifyBlocked;

  const rows: ReactNode[] = [];
  if (stoppedEarly) {
    rows.push(
      <Notice
        key="stopped"
        tone="bad"
        icon={<WarningIcon />}
        title={t(
          data.pageCount === 1
            ? "audit.details.optic.stopped_early_one"
            : "audit.details.optic.stopped_early_many",
          { count: fmtInt(data.pageCount) },
        )}
      >
        {t("audit.details.optic.stopped_early_before")}
        <a className="o-link" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>
        {t("audit.details.optic.stopped_early_after")}
      </Notice>,
    );
  }
  if (shopifyRateLimited) {
    rows.push(
      <ShopifyRateLimitAlert
        key="shopify-429"
        projectId={projectId}
        audit={audit}
        rateLimitedCount={rateLimitedCount}
      />,
    );
  }
  if (shopifyBlocked) {
    rows.push(
      <ShopifyCrawlWarning key="shopify" projectId={projectId} audit={audit} />,
    );
  }
  if (!shopifyNotice && blockedCount > 0) {
    rows.push(
      <Notice
        key="blocked"
        icon={<ShieldWarningIcon />}
        title={
          audit.status === AuditStatus.Refused && rateLimitedCount === 0
            ? t("audit.bot_blocked_site_title")
            : t(
                blockedCount === 1
                  ? "audit.details.optic.bot_blocked_pages_one"
                  : "audit.details.optic.bot_blocked_pages_many",
                { count: fmtInt(blockedCount) },
              )
        }
      >
        <BotProtectionAdvice projectId={projectId} rendered={rendered} />
      </Notice>,
    );
  }
  if (!shopifyNotice && (rateLimitedCount > 0 || crawlStopped)) {
    rows.push(
      <Notice
        key="rate"
        icon={<ShieldWarningIcon />}
        title={
          crawlStopped
            ? t("audit.rate_limited_stopped_title")
            : t(
                rateLimitedCount === 1
                  ? "audit.details.optic.rate_limited_pages_one"
                  : "audit.details.optic.rate_limited_pages_many",
                { count: fmtInt(rateLimitedCount) },
              )
        }
      >
        {crawlStopped
          ? t("audit.rate_limited_stopped_desc")
          : t("audit.rate_limited_pages_desc")}
        {t("audit.details.optic.rate_limited_advice_before")}
        <a
          className="o-link"
          href="https://openseo.so/docs/crawler"
          target="_blank"
          rel="noreferrer"
        >
          {t("audit.crawler_link_text")}
        </a>
        .
      </Notice>,
    );
  }
  if (hasShells) {
    rows.push(
      <Notice
        key="shells"
        icon={<FileCodeIcon />}
        title={t("audit.warnings.shells_title")}
      >
        {rendered
          ? t("audit.warnings.shells_rendered_desc")
          : t("audit.warnings.shells_not_rendered_desc")}
      </Notice>,
    );
  }
  if (rendered && unreadCount > 0) {
    rows.push(
      <Notice
        key="unread"
        icon={<FileCodeIcon />}
        title={t("audit.warnings.unread_pages_title", {
          count: fmtInt(unreadCount),
          pages:
            unreadCount === 1
              ? t("audit.page_singular")
              : t("audit.page_plural"),
        })}
      >
        {t("audit.warnings.unread_pages_desc")}
      </Notice>,
    );
  }
  if (rows.length === 0) return null;
  return (
    <section
      className="o-panel o-thick o-cast o-notices"
      aria-label={t("audit.details.optic.notes_on_report_aria")}
    >
      {rows}
    </section>
  );
}
