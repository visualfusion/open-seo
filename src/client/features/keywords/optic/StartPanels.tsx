import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CaretRightIcon,
  ClockCounterClockwiseIcon,
  LightbulbIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import { useLocale, type Locale } from "@/client/lib/i18n";
import { CountryFlag } from "@/client/components/CountryFlag";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { generateKeywordSuggestions } from "@/serverFunctions/keywords";
import { KeywordSuggestionReason } from "@/shared/keyword-suggestions";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { keywordSuggestionsQueryOptions } from "@/client/features/keywords/page/KeywordSuggestions";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { SkeletonRows, Spinner } from "@/client/components/optic";
import { normalizeKeyword } from "@/shared/keyword-text";

// Most suggestions are the site's own topics, so only Search Console's are named.
const REASON_NOTE_KEYS: Record<KeywordSuggestionReason, string | null> = {
  [KeywordSuggestionReason.CloseToTopThree]:
    "keywords.optic.reason_close_top_3",
  [KeywordSuggestionReason.CloseToPageOne]:
    "keywords.optic.reason_close_page_1",
  [KeywordSuggestionReason.FromYourSite]: null,
};

const EXAMPLES = [
  "keyword research tool",
  "best * for small business",
  "how to start a podcast",
];

function ago(timestamp: number, locale: Locale) {
  const relative = new Intl.RelativeTimeFormat(locale, {
    numeric: "auto",
    style: "short",
  });
  const minutes = Math.round((timestamp - Date.now()) / 60_000);
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

/** Before the first search: past searches, and searches worth running next. */
export function StartPanels({
  controller,
  projectId,
}: {
  controller: KeywordResearchControllerState;
  projectId: string;
}) {
  const { locale, t } = useLocale();
  const suggestionsQuery = useQuery(keywordSuggestionsQueryOptions(projectId));
  const searched = new Set(
    controller.history.map((item) => normalizeKeyword(item.keyword)),
  );
  const suggestions = (suggestionsQuery.data?.suggestions ?? []).filter(
    (suggestion) => !searched.has(suggestion.keyword),
  );
  const showSuggestions =
    suggestionsQuery.isPending ||
    suggestionsQuery.isError ||
    suggestions.length > 0 ||
    Boolean(suggestionsQuery.data?.canGenerate);
  const group = controller.preferredGroupKeywords ? true : undefined;
  const firstVisit =
    controller.historyLoaded && controller.history.length === 0;

  return (
    <div className={cn("o-start", !showSuggestions && "o-one")}>
      <section
        className="o-panel o-thick o-cast"
        aria-labelledby="recent-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title flex items-center gap-2" id="recent-title">
            {firstVisit ? (
              <MagnifyingGlassIcon aria-hidden />
            ) : (
              <ClockCounterClockwiseIcon aria-hidden />
            )}
            {firstVisit
              ? t("keywords.optic.try_a_search")
              : t("keywords.recent_searches")}
          </h2>
        </div>
        {firstVisit ? (
          <ul className="o-tiles">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <Link
                  className="o-tile"
                  from="/p/$projectId/keywords"
                  to="/p/$projectId/keywords"
                  params={{ projectId }}
                  search={{ q: example, grp: group }}
                  replace
                >
                  <MagnifyingGlassIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>{example}</b>
                  </span>
                  <CaretRightIcon className="o-chev" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="o-tiles">
            {controller.history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <Link
                  className="o-tile o-has-remove"
                  aria-label={`${item.keyword} ${item.locationName}`}
                  from="/p/$projectId/keywords"
                  to="/p/$projectId/keywords"
                  params={{ projectId }}
                  search={{
                    q: item.keyword,
                    loc: item.locationCode,
                    locName: item.localLocationName,
                    grp: item.grp ?? group,
                    mode: item.mode,
                    kLimit: item.kLimit,
                    cs: item.cs,
                  }}
                  replace
                >
                  <MagnifyingGlassIcon aria-hidden />
                  <span className="o-tile-main">
                    <b>{item.keyword}</b>
                    <small>
                      <CountryFlag locationCode={item.locationCode} />
                      {item.locationName}
                    </small>
                  </span>
                  <span className="o-note o-tnum">
                    {ago(item.timestamp, locale)}
                  </span>
                </Link>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn o-remove"
                  aria-label={t("keywords.optic.remove_recent_aria", {
                    keyword: item.keyword,
                  })}
                  onClick={() => controller.removeHistoryItem(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showSuggestions ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="suggested-title"
        >
          <div className="o-sub-head">
            <h2
              className="o-sub-title flex items-center gap-2"
              id="suggested-title"
            >
              <LightbulbIcon className="size-4 text-(--o-ink-3)" aria-hidden />
              {t("keywords.optic.suggested_title")}
            </h2>
          </div>
          {suggestionsQuery.isPending ? (
            <SkeletonRows
              label={t("keywords.optic.loading_suggestions")}
              rows={3}
            />
          ) : suggestionsQuery.isError ? (
            <div className="o-msg o-compact" role="alert">
              <h3>{t("keywords.optic.suggestions_error_title")}</h3>
              <p>
                {getStandardErrorMessage(
                  suggestionsQuery.error,
                  t("ui.details.something_wrong"),
                )}
              </p>
              <div className="o-actions">
                <button
                  type="button"
                  className="o-btn o-btn-secondary o-sm"
                  onClick={() => void suggestionsQuery.refetch()}
                  disabled={suggestionsQuery.isFetching}
                >
                  {t("ui.error_boundary.try_again")}
                </button>
              </div>
            </div>
          ) : (
            <>
              {suggestions.length > 0 ? (
                <ul className="o-tiles">
                  {suggestions.slice(0, 8).map((suggestion) => {
                    const reasonKey = REASON_NOTE_KEYS[suggestion.reason];
                    return (
                      <li key={suggestion.keyword}>
                        <Link
                          className="o-tile"
                          from="/p/$projectId/keywords"
                          to="/p/$projectId/keywords"
                          params={{ projectId }}
                          search={{ q: suggestion.keyword, grp: group }}
                          replace
                        >
                          <SparkleIcon aria-hidden />
                          <span className="o-tile-main">
                            <b>{suggestion.keyword}</b>
                          </span>
                          {reasonKey ? (
                            <span className="o-note">{t(reasonKey)}</span>
                          ) : null}
                          <CaretRightIcon className="o-chev" aria-hidden />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {suggestionsQuery.data?.canGenerate ? (
                <GenerateSuggestions projectId={projectId} />
              ) : null}
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}

function GenerateSuggestions({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const generate = useMutation({
    mutationFn: () => generateKeywordSuggestions({ data: { projectId } }),
    // The error shows inline above the button.
    meta: { errorToast: false },
    // Stay pending until the new topics load.
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: keywordSuggestionsQueryOptions(projectId).queryKey,
      }),
  });
  const outOfCredits = getErrorCode(generate.error) === "INSUFFICIENT_CREDITS";

  return (
    <div className="o-msg o-compact">
      <span className="o-ic">
        <SparkleIcon aria-hidden />
      </span>
      <h3>{t("keywords.optic.generate_title")}</h3>
      <p>
        {isHostedClientAuthMode()
          ? t("keywords.optic.generate_desc_hosted")
          : t("keywords.optic.generate_desc_selfhost")}
      </p>
      {generate.isError ? (
        <p className="mt-2 text-(--o-bad)" role="alert">
          {outOfCredits
            ? t("keywords.optic.out_of_credits_period")
            : t("keywords.optic.generate_error")}
        </p>
      ) : null}
      <div className="o-actions">
        {outOfCredits ? (
          <GetCreditsButton />
        ) : (
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            disabled={generate.isPending}
            onClick={() => generate.mutate()}
          >
            {generate.isPending ? <Spinner size="xs" /> : null}
            {t("keywords.optic.generate_button")}
          </button>
        )}
      </div>
    </div>
  );
}
