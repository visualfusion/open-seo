import { Link } from "@tanstack/react-router";
import {
  ChartBarIcon,
  CaretRightIcon,
  GlobeIcon,
  ClockCounterClockwiseIcon,
  QuotesIcon,
  SparkleIcon,
  TrendUpIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import { useLocale } from "@/client/lib/i18n";
import { type ResearchScope } from "@/shared/researchScope";
import { COMPETITOR_COST_USD, LOOKUP_COST_USD } from "./BrandSearchBar";
import { ago, SCOPE_LABEL_KEYS } from "./marks";

type HistoryItem = {
  query: string;
  competitors: string[];
  scope?: ResearchScope;
  timestamp: number;
};

type Suggestion = {
  query: string;
  competitors: string[];
  note: string;
};

/** The URL search for one lookup. */
function lookupSearch(
  query: string,
  competitors: string[],
  scope?: ResearchScope,
) {
  return {
    q: query,
    c: competitors.length > 0 ? competitors.join(",") : undefined,
    scope,
  };
}

/**
 * Before the first lookup: past lookups, and lookups worth running for this
 * project's own site and the competitors it tracks.
 */
export function BrandStartPanels({
  projectId,
  history,
  historyLoaded,
  onRemove,
  suggestions,
}: {
  projectId: string;
  history: HistoryItem[];
  historyLoaded: boolean;
  onRemove: (timestamp: number) => void;
  suggestions: Suggestion[];
}) {
  const { t } = useLocale();
  const firstVisit = historyLoaded && history.length === 0;
  const whatYouGet = [
    {
      icon: TrendUpIcon,
      title: t("brand_lookup.details.get1_title"),
      body: t("brand_lookup.details.get1_body"),
    },
    {
      icon: QuotesIcon,
      title: t("brand_lookup.details.get2_title"),
      body: t("brand_lookup.details.get2_body"),
    },
    {
      icon: ChartBarIcon,
      title: t("brand_lookup.details.get3_title"),
      body: t("brand_lookup.details.get3_body"),
    },
  ];

  return (
    <div className={cn("o-start", suggestions.length === 0 && "o-one")}>
      <section
        className="o-panel o-thick o-cast"
        aria-labelledby="recent-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title flex items-center gap-2" id="recent-title">
            {firstVisit ? (
              <SparkleIcon className="size-4 text-(--o-ink-3)" aria-hidden />
            ) : (
              <ClockCounterClockwiseIcon
                className="size-4 text-(--o-ink-3)"
                aria-hidden
              />
            )}
            {firstVisit
              ? t("brand_lookup.details.what_lookup_shows")
              : t("brand_lookup.details.recent_lookups")}
          </h2>
        </div>
        {firstVisit ? (
          <ul className="bl-gets">
            {whatYouGet.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon aria-hidden />
                <span>
                  <b>{title}</b>
                  <small>{body}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="o-tiles">
            {history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <Link
                  className="o-tile o-has-remove"
                  from="/p/$projectId/brand-lookup"
                  to="/p/$projectId/brand-lookup"
                  params={{ projectId }}
                  search={lookupSearch(
                    item.query,
                    item.competitors,
                    item.scope,
                  )}
                  replace
                >
                  <GlobeIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>
                      {item.query}
                      {/* Only non-default scopes are stored, so this always adds
                          something the query doesn't say. */}
                      {item.scope ? (
                        <span className="bl-tile-scope">
                          {t(SCOPE_LABEL_KEYS[item.scope])}
                        </span>
                      ) : null}
                    </b>
                    <small>
                      <span className="truncate">
                        {item.competitors.length > 0
                          ? t("brand_lookup.details.vs_list", {
                              list: item.competitors.join(", "),
                            })
                          : t("brand_lookup.details.no_competitors")}
                      </span>
                    </small>
                  </span>
                  <span className="o-note o-tnum">{ago(item.timestamp)}</span>
                </Link>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn o-remove"
                  aria-label={t("brand_lookup.details.remove_recent_lookup", {
                    query: item.query,
                  })}
                  onClick={() => onRemove(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {suggestions.length > 0 ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="suggested-title"
        >
          <div className="o-sub-head">
            <h2
              className="o-sub-title flex items-center gap-2"
              id="suggested-title"
            >
              <SparkleIcon className="size-4 text-(--o-ink-3)" aria-hidden />
              {t("brand_lookup.details.suggested_for_site")}
            </h2>
          </div>
          <ul className="o-tiles">
            {suggestions.map((suggestion) => {
              const cost =
                LOOKUP_COST_USD +
                (suggestion.competitors.length > 0 ? COMPETITOR_COST_USD : 0);
              return (
                <li
                  key={`${suggestion.query}|${suggestion.competitors.join()}`}
                >
                  <Link
                    className="o-tile"
                    from="/p/$projectId/brand-lookup"
                    to="/p/$projectId/brand-lookup"
                    params={{ projectId }}
                    search={lookupSearch(
                      suggestion.query,
                      suggestion.competitors,
                    )}
                    replace
                  >
                    {suggestion.competitors.length > 0 ? (
                      <UsersIcon aria-hidden />
                    ) : (
                      <GlobeIcon aria-hidden />
                    )}
                    <span className="o-tile-main">
                      <b>
                        {suggestion.query}
                        {suggestion.competitors.length > 0
                          ? ` ${t("brand_lookup.details.vs_list", {
                              list: suggestion.competitors.join(", "),
                            })}`
                          : ""}
                      </b>
                      <small>{suggestion.note}</small>
                    </span>
                    <span
                      className="o-note o-tnum"
                      title={t("ai_visibility.estimated_cost")}
                    >
                      ${cost.toFixed(2)}
                    </span>
                    <CaretRightIcon className="o-chev" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
