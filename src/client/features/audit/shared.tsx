import { useQuery } from "@tanstack/react-query";
import { getAuditCapabilities } from "@/serverFunctions/audit";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import { getCurrentLocale, type Locale, useLocale } from "@/client/lib/i18n";

export function extractPathname(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function formatStartedAt(
  dateStr: string,
  locale: Locale = getCurrentLocale(),
): string {
  return parseDbTimestamp(dateStr).toLocaleString(
    locale === "de" ? "de-DE" : "en-US",
    {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    },
  );
}

/** Whether this deployment can render JavaScript in site audits. */
export function useAuditCapabilities(projectId: string) {
  return useQuery({
    queryKey: ["audit-capabilities", projectId],
    queryFn: () => getAuditCapabilities({ data: { projectId } }),
  });
}

/** What to do when a site's bot protection blocked the crawler. */
export function BotProtectionAdvice({
  projectId,
  rendered,
}: {
  projectId: string;
  /** Whether this audit already rendered JavaScript. */
  rendered: boolean;
}) {
  const { t } = useLocale();
  const canRender =
    useAuditCapabilities(projectId).data?.canRenderJavaScript === true;
  const desktopCrawlers = (
    <>
      <a
        href="https://github.com/PhialsBasement/LibreCrawl"
        target="_blank"
        rel="noreferrer"
      >
        LibreCrawl
      </a>{" "}
      {t("audit.details.optic.or")}{" "}
      <a
        href="https://www.screamingfrog.co.uk/seo-spider/"
        target="_blank"
        rel="noreferrer"
      >
        Screaming Frog
      </a>
    </>
  );

  const key =
    !rendered && canRender
      ? "audit.details.optic.bot_advice_render"
      : rendered
        ? "audit.details.optic.bot_advice_rendered"
        : "audit.details.optic.bot_advice_desktop";
  const parts = t(key).split("{crawlers}");
  return (
    <>
      {parts[0]}
      {desktopCrawlers}
      {parts[1]}
    </>
  );
}
