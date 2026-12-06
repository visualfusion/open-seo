import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import { fmtInt, type GridColumn, Favicon } from "@/client/components/optic";
import { useLocale } from "@/client/lib/i18n";
import { safeHttpUrl } from "@/shared/safe-url";
import {
  formatPlatformLabel,
  PLATFORM_SHORT_LABEL,
} from "@/client/features/ai-search/platformLabels";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import { ModelIcon } from "./marks";

export type TopPageRow = BrandLookupResult["topPages"][number];
export type TopQueryRow = BrandLookupResult["topQueries"][number];
type Platform = TopPageRow["platform"];

function platformColumn<T extends { platform: Platform }>(
  t: (key: string) => string,
): GridColumn<T> {
  return {
    id: "platform",
    header: t("brand_lookup.citations.col_platform"),
    width: "112px",
    hideBelow: 640,
    cell: (row) => (
      <span className="bl-platform" title={formatPlatformLabel(row.platform)}>
        <ModelIcon k={row.platform} />
        {PLATFORM_SHORT_LABEL[row.platform]}
      </span>
    ),
  };
}

function count(value: number | null) {
  return value == null ? <span className="o-nil">–</span> : fmtInt(value);
}

function urlPath(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const path = `${url.pathname}${url.search}`;
    return path === "/" ? "" : path;
  } catch {
    return "";
  }
}

function normalizeDomain(value: string): string {
  return value.replace(/^www\./i, "").toLowerCase();
}

/**
 * The lookup targets a domain with include_subdomains, so the target's own
 * pages can surface under any subdomain (docs.acme.com for acme.com): those
 * are marked as yours too.
 */
function isTargetDomain(domain: string, targetDomain: string): boolean {
  const candidate = normalizeDomain(domain);
  const target = normalizeDomain(targetDomain);
  return candidate === target || candidate.endsWith(`.${target}`);
}

/** A cited page: site first, then its path, linking out. */
function PageCell({
  row,
  targetDomain,
}: {
  row: TopPageRow;
  targetDomain: string | null;
}) {
  const { t } = useLocale();
  // Provider URLs are untrusted: only http(s) links become clickable.
  const href = safeHttpUrl(row.url);
  const domain = normalizeDomain(row.domain ?? "");
  const path = urlPath(row.url);
  const own =
    targetDomain != null &&
    row.domain != null &&
    isTargetDomain(row.domain, targetDomain);
  const body = (
    <>
      <span className="bl-page-top">
        <Favicon domain={domain} />
        <b>{domain || row.url}</b>
        {own ? (
          <span className="bl-you">{t("brand_lookup.sov.you_badge")}</span>
        ) : null}
        {href ? <ArrowSquareOutIcon className="bl-ext" aria-hidden /> : null}
      </span>
      {path ? <span className="bl-page-path">{path}</span> : null}
    </>
  );
  return href ? (
    <a
      className="bl-page"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={row.url}
    >
      {body}
    </a>
  ) : (
    <span className="bl-page" title={row.url}>
      {body}
    </span>
  );
}

const SHOWN_PROMPTS = 2;

/**
 * The sampled prompts whose answers cited this page, each one click from
 * Prompt Explorer. Two show; the rest open in place.
 */
function CitedForCell({
  keywords,
  projectId,
  brand,
}: {
  keywords: TopPageRow["keywords"];
  projectId: string;
  brand: string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  if (keywords.length === 0) return <span className="o-nil">–</span>;
  const shown = open ? keywords : keywords.slice(0, SHOWN_PROMPTS);
  const hidden = keywords.length - shown.length;
  return (
    <ul className="bl-cited">
      {shown.map((keyword) => (
        <li key={keyword.question}>
          <Link
            to="/p/$projectId/prompt-explorer"
            params={{ projectId }}
            search={{ q: keyword.question, hb: brand || undefined }}
            title={t("brand_lookup.details.ask_in_prompt_explorer")}
          >
            {keyword.question}
          </Link>
          {keyword.aiSearchVolume != null ? (
            <span
              className="bl-cited-vol"
              title={t("brand_lookup.details.ai_search_vol_of_prompt")}
            >
              {fmtInt(keyword.aiSearchVolume)}
            </span>
          ) : null}
        </li>
      ))}
      {hidden > 0 || open ? (
        <li>
          <button
            type="button"
            className="bl-more"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open
              ? t("brand_lookup.details.show_fewer")
              : t("brand_lookup.details.count_more", { count: hidden })}
          </button>
        </li>
      ) : null}
    </ul>
  );
}

export function pageColumns({
  showPlatform,
  targetDomain,
  projectId,
  brand,
  t,
}: {
  showPlatform: boolean;
  targetDomain: string | null;
  projectId: string;
  brand: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}): GridColumn<TopPageRow>[] {
  return [
    {
      id: "url",
      header: t("brand_lookup.details.col_cited_page"),
      width: "minmax(200px, 1.1fr)",
      help: t("brand_lookup.details.col_cited_page_help"),
      cell: (row) => <PageCell row={row} targetDomain={targetDomain} />,
    },
    ...(showPlatform ? [platformColumn<TopPageRow>(t)] : []),
    {
      id: "keywords",
      header: t("brand_lookup.citations.col_cited_for"),
      width: "minmax(200px, 1fr)",
      help: t("brand_lookup.details.col_cited_for_help"),
      hideBelow: 720,
      cell: (row) => (
        <CitedForCell
          keywords={row.keywords}
          projectId={projectId}
          brand={brand}
        />
      ),
    },
    {
      id: "mentions",
      header: t("brand_lookup.results.mentions_col"),
      width: "100px",
      align: "end",
      sortable: true,
      help: t("brand_lookup.details.col_mentions_help"),
      hideBelow: 520,
      cell: (row) => count(row.mentions),
    },
    {
      id: "capturedVolume",
      header: t("brand_lookup.results.ai_vol_col"),
      width: "144px",
      align: "end",
      sortable: true,
      help: t("brand_lookup.details.col_source_vol_help"),
      cell: (row) => count(row.capturedVolume),
    },
  ];
}

export function queryColumns({
  showPlatform,
  projectId,
  brand,
  t,
}: {
  showPlatform: boolean;
  projectId: string;
  brand: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}): GridColumn<TopQueryRow>[] {
  return [
    {
      id: "question",
      header: t("brand_lookup.details.col_prompt"),
      width: "minmax(220px, 1fr)",
      help: t("brand_lookup.details.col_prompt_help"),
      cell: (row) => (
        <span className="bl-q">
          <Link
            className="bl-q-text"
            to="/p/$projectId/prompt-explorer"
            params={{ projectId }}
            search={{ q: row.question, hb: brand || undefined }}
            title={t("brand_lookup.details.ask_in_prompt_explorer")}
          >
            {row.question}
          </Link>
          {row.brandsMentioned.length > 0 ? (
            <span className="bl-q-sub">
              {t("brand_lookup.details.brands_named_prefix", {
                brands: row.brandsMentioned.slice(0, 5).join(", "),
              })}
            </span>
          ) : null}
        </span>
      ),
    },
    ...(showPlatform ? [platformColumn<TopQueryRow>(t)] : []),
    {
      id: "aiSearchVolume",
      header: t("brand_lookup.results.ai_vol_col"),
      width: "144px",
      align: "end",
      sortable: true,
      help: t("brand_lookup.details.col_ai_vol_help"),
      cell: (row) => count(row.aiSearchVolume),
    },
  ];
}
