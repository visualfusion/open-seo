import type { ReactNode } from "react";
import {
  InfoIcon,
  ArrowClockwiseIcon,
  MagnifyingGlassIcon,
  WarningIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { fmtInt, SectionMessage, Spinner } from "@/client/components/optic";
import {
  TrendChart,
  trendRange,
} from "@/client/features/keywords/optic/TrendChart";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import { useLocale } from "@/client/lib/i18n";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import { BrandLookupCitations } from "./BrandLookupCitationsCard";
import {
  BrandLookupShareOfVoice,
  sharePercent,
} from "./BrandLookupShareOfVoice";
import { DomainLevelBadge } from "./DomainLevelBadge";
import { ago, ModelIcon, SCOPE_LABEL_KEYS } from "./marks";

type Platform = BrandLookupResult["perPlatform"][number];

/**
 * A lookup's results, summary first: how often AI answers cite the brand, the
 * demand behind those answers, and its share against competitors. The prompts
 * and pages that cite it follow.
 */
export function BrandLookupResults({
  result,
  projectId,
  onAddCompetitors,
  onRetry,
  retrying,
  onSearchAgain,
}: {
  result: BrandLookupResult;
  projectId: string;
  /** Opens the competitors field in the search bar. */
  onAddCompetitors: () => void;
  onRetry: () => void;
  retrying: boolean;
  /** Focuses the search bar. */
  onSearchAgain: () => void;
}) {
  const { t } = useLocale();
  if (!result.hasData) {
    const failed = result.perPlatform.filter((p) => p.status === "error");
    const allFailed =
      result.perPlatform.length > 0 &&
      failed.length === result.perPlatform.length;
    const failedNames = failed.map((p) => formatPlatformLabel(p.platform));
    const joinedFailed =
      failedNames.length > 1
        ? t("brand_lookup.details.and_conjunction", {
            list: failedNames.slice(0, -1).join(", "),
            last: failedNames.at(-1) ?? "",
          })
        : (failedNames[0] ?? "");
    return (
      <section className="o-panel o-thick o-cast">
        {allFailed ? (
          <SectionMessage
            icon={WarningIcon}
            tone="warn"
            title={t("brand_lookup.details.mention_data_unavailable")}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={onRetry}
                disabled={retrying}
              >
                {retrying ? (
                  <Spinner size="xs" />
                ) : (
                  <ArrowClockwiseIcon aria-hidden />
                )}
                {t("ui.error_boundary.try_again")}
              </button>
            }
          >
            {t("brand_lookup.details.couldnt_reach_platforms", {
              target: result.resolvedTarget,
            })}
          </SectionMessage>
        ) : (
          <SectionMessage
            icon={InfoIcon}
            title={t("brand_lookup.details.no_mentions_title", {
              target: result.resolvedTarget,
            })}
            actions={
              <button
                type="button"
                className="o-btn o-btn-secondary o-sm"
                onClick={onSearchAgain}
              >
                <MagnifyingGlassIcon aria-hidden />
                {t("brand_lookup.details.look_up_another_brand")}
              </button>
            }
          >
            {failed.length > 0
              ? t(
                  failed.length === 1
                    ? "brand_lookup.details.platforms_unavailable_one"
                    : "brand_lookup.details.platforms_unavailable_many",
                  { platforms: joinedFailed },
                )
              : t("brand_lookup.details.neither_platform_cites")}
          </SectionMessage>
        )}
      </section>
    );
  }

  return (
    <>
      <Overview result={result} onAddCompetitors={onAddCompetitors} />
      <BrandLookupCitations result={result} projectId={projectId} />
    </>
  );
}

function Overview({
  result,
  onAddCompetitors,
}: {
  result: BrandLookupResult;
  onAddCompetitors: () => void;
}) {
  const { locale, t } = useLocale();
  const sov = result.shareOfVoice;
  const target = sov?.entries.find((entry) => entry.isTarget) ?? null;
  const rank = target && sov ? sov.entries.indexOf(target) + 1 : null;
  const trend = result.monthlyVolume.map((entry) => ({
    year: entry.year,
    month: entry.month,
    searchVolume: entry.volume ?? 0,
  }));
  const range = trendRange(trend);
  const domainLevel = result.aggregatesAreDomainLevel;

  return (
    <section
      className="o-panel bl-overview o-thick o-cast"
      aria-labelledby="bl-title"
    >
      <div className="bl-ov-main">
        <div className="o-ov-top">
          <div className="o-ov-head">
            <h2 id="bl-title" title={result.resolvedTarget}>
              {result.resolvedTarget}
            </h2>
            <span className="o-tag">
              {result.detectedTargetType === "domain"
                ? t("brand_lookup.details.target_domain")
                : t("brand_lookup.details.target_brand_name")}
              {result.scope ? (
                <>
                  <span className="bl-tag-sep" aria-hidden>
                    ·
                  </span>
                  {t(SCOPE_LABEL_KEYS[result.scope])}
                </>
              ) : null}
            </span>
            {domainLevel ? (
              <DomainLevelBadge
                tooltip={t("brand_lookup.details.domain_level_tip_short")}
              />
            ) : null}
            <span className="o-grow" />
            <span className="pe-when">
              {t("brand_lookup.details.updated_ago", {
                ago: ago(new Date(result.fetchedAt).getTime()),
              })}
            </span>
          </div>
          <dl className="o-metrics">
            <Metric
              label={t("brand_lookup.details.ai_mentions")}
              help={t("brand_lookup.details.ai_mentions_help")}
              value={result.totalMentions}
              split={result.perPlatform.map((p) => ({
                platform: p,
                value: p.mentions,
              }))}
            />
            <Metric
              label={t("brand_lookup.results.ai_vol_col")}
              help={t("brand_lookup.details.ai_search_volume_help")}
              value={result.totalAiSearchVolume}
              split={result.perPlatform.map((p) => ({
                platform: p,
                value: p.aiSearchVolume,
              }))}
            />
            {target && sov ? (
              <div className="o-metric">
                <dt>{t("brand_lookup.sov.title")}</dt>
                <dd>
                  <span
                    className={target.sharePct == null ? "o-v o-nil" : "o-v"}
                  >
                    {target.sharePct == null
                      ? "–"
                      : sharePercent(target.sharePct)}
                  </span>
                </dd>
                <p className="bl-split">
                  {rank === 1
                    ? sov.entries.length === 2
                      ? t("brand_lookup.details.leads_competitor_one")
                      : t("brand_lookup.details.leads_competitor_many", {
                          count: sov.entries.length - 1,
                        })
                    : t("brand_lookup.details.rank_of_total_behind", {
                        ordinal: ordinal(rank ?? 0, locale),
                        total: sov.entries.length,
                        leader: sov.entries[0]?.label ?? "",
                      })}
                </p>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="o-trend-wrap">
          <div className="o-sub-head">
            <h3 className="o-sub-title">
              {t("brand_lookup.details.search_demand_by_month")}
              {range ? <span className="o-hint">{range}</span> : null}
            </h3>
          </div>
          {trend.length > 0 ? (
            <TrendChart
              trend={trend}
              label={t("brand_lookup.details.monthly_searches_chart_label", {
                target: result.resolvedTarget,
              })}
            />
          ) : (
            <div className="o-chart-empty">
              {t("brand_lookup.details.no_monthly_data")}
            </div>
          )}
          <p className="bl-trend-note">
            {t("brand_lookup.details.trend_note", {
              target: result.resolvedTarget,
            })}
          </p>
        </div>
      </div>
      <aside className="bl-ov-side" aria-label={t("brand_lookup.sov.title")}>
        {sov ? (
          <BrandLookupShareOfVoice
            shareOfVoice={sov}
            isDomainLevel={domainLevel}
          />
        ) : (
          <CompareInvite onAdd={onAddCompetitors} />
        )}
      </aside>
    </section>
  );
}

function Metric({
  label,
  help,
  value,
  split,
}: {
  label: string;
  help: string;
  value: number | null;
  split: { platform: Platform; value: number | null }[];
}) {
  const { t } = useLocale();
  return (
    <div className="o-metric">
      <dt title={help}>{label}</dt>
      <dd>
        <span className={value == null ? "o-v o-nil" : "o-v"}>
          {fmtInt(value)}
        </span>
      </dd>
      <p className="bl-split">
        {split.map(({ platform, value: part }) => (
          <span
            key={platform.platform}
            title={
              platform.platform === "chat_gpt"
                ? t("brand_lookup.results.chatgpt_us_tip")
                : undefined
            }
          >
            <ModelIcon k={platform.platform} />
            {platform.platform === "chat_gpt" ? "ChatGPT" : "Google"}{" "}
            {platform.status === "error" ? (
              <em className="bl-bad">
                {t("brand_lookup.details.unavailable_lower")}
              </em>
            ) : (
              <b className="o-tnum">{fmtInt(part)}</b>
            )}
          </span>
        ))}
      </p>
    </div>
  );
}

function CompareInvite({ onAdd }: { onAdd: () => void }): ReactNode {
  const { t } = useLocale();
  return (
    <div className="bl-invite">
      <span className="bl-invite-ic">
        <UsersIcon aria-hidden />
      </span>
      <h3>{t("brand_lookup.details.compare_invite_title")}</h3>
      <p>{t("brand_lookup.details.compare_invite_desc")}</p>
      <button
        type="button"
        className="o-btn o-btn-secondary o-sm"
        onClick={onAdd}
      >
        {t("brand_lookup.details.add_competitors")}
      </button>
    </div>
  );
}

function ordinal(n: number, locale: string) {
  if (locale === "de") return `${n}.`;
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? "th"
      : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ??
        "th");
  return `${n}${suffix}`;
}
