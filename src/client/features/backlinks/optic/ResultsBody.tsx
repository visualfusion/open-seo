import type { ReactNode } from "react";
import {
  WarningIcon,
  ArrowClockwiseIcon,
  MagnifyingGlassMinusIcon,
} from "@phosphor-icons/react";
import { getErrorCode } from "@/client/lib/error-messages";
import { useLocale } from "@/client/lib/i18n";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { fmtInt, Pager, Seg, Spinner } from "@/client/components/optic";
import {
  BACKLINKS_PAGE_SIZES,
  DEFAULT_BACKLINKS_SPAM_THRESHOLD,
  type BacklinksTab,
} from "@/types/schemas/backlinks";
import { plural } from "./shared";
import { GhostRows } from "./States";

export type ResultsStatus = {
  /** No rows for this view yet: the first load of a view. */
  loading: boolean;
  /** Rows on screen are from the previous sort, page or filters. */
  refreshing: boolean;
  /** Rows for the current request, or the last good ones after a failed refetch. */
  hasRows: boolean;
  errorMessage: string | null;
  error: unknown;
  /** Over the filter-condition budget: the request never ran. */
  budgetError: string | null;
  onRetry?: () => void;
  retrying: boolean;
};

const openFilters = () =>
  document.querySelector<HTMLButtonElement>("[data-filter-trigger]")?.click();

/**
 * What the results panel shows under its head: the table, or the message that
 * takes its place (loading, error, empty, over the filter budget).
 */
export function ResultsBody({
  tab,
  status,
  filtered,
  spamHidden,
  onShowSpam,
  noun,
  isEmpty,
  onClearFilters,
  children,
}: {
  tab: BacklinksTab;
  status: ResultsStatus;
  filtered: boolean;
  /** Links only: likely spam is hidden, so an empty list may not be the whole story. */
  spamHidden: boolean;
  onShowSpam: () => void;
  noun: { one: string; many: string };
  isEmpty: boolean;
  onClearFilters: () => void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  if (status.budgetError) {
    return (
      <Message
        tone="warn"
        title={t("backlinks.optic.too_many_filters_title")}
        text={status.budgetError}
        actions={
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={openFilters}
          >
            {t("backlinks.optic.edit_filters")}
          </button>
        }
      />
    );
  }
  if (status.loading) {
    return (
      <GhostRows
        tab={tab}
        label={t("backlinks.optic.loading_noun", { noun: noun.many })}
      />
    );
  }
  const outOfCredits = getErrorCode(status.error) === "INSUFFICIENT_CREDITS";
  const retry = status.onRetry ? (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      disabled={status.retrying}
      onClick={status.onRetry}
    >
      {status.retrying ? (
        <Spinner size="xs" />
      ) : (
        <ArrowClockwiseIcon aria-hidden />
      )}
      {t("ui.error_boundary.try_again")}
    </button>
  ) : null;

  if (status.errorMessage && !status.hasRows) {
    return (
      <Message
        tone={outOfCredits ? "warn" : "bad"}
        title={
          outOfCredits
            ? t("keywords.optic.out_of_credits")
            : t("backlinks.optic.could_not_load_noun", { noun: noun.many })
        }
        text={status.errorMessage}
        actions={outOfCredits ? <GetCreditsButton /> : retry}
      />
    );
  }
  if (isEmpty && !status.errorMessage) {
    return filtered ? (
      <Message
        icon={MagnifyingGlassMinusIcon}
        title={t("backlinks.optic.no_match_noun", { noun: noun.many })}
        text={t("backlinks.optic.no_match_desc")}
        actions={
          <>
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={openFilters}
            >
              {t("backlinks.optic.edit_filters")}
            </button>
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm"
              onClick={onClearFilters}
            >
              {t("keywords.optic.clear_all_filters")}
            </button>
          </>
        }
      />
    ) : spamHidden ? (
      <Message
        icon={MagnifyingGlassMinusIcon}
        title={t("backlinks.optic.no_without_spam", { noun: noun.many })}
        text={t("backlinks.optic.spam_hidden_desc", {
          threshold: DEFAULT_BACKLINKS_SPAM_THRESHOLD,
        })}
        actions={
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={onShowSpam}
          >
            {t("backlinks.optic.show_likely_spam")}
          </button>
        }
      />
    ) : (
      <Message
        icon={MagnifyingGlassMinusIcon}
        title={t("backlinks.optic.no_noun_found", { noun: noun.many })}
        text={
          tab === "pages"
            ? t("backlinks.optic.no_pages_links_desc")
            : t("backlinks.optic.no_links_crawled_desc")
        }
      />
    );
  }
  return (
    <>
      {status.errorMessage ? (
        <div className="o-error-strip bl-strip" role="alert">
          <WarningIcon aria-hidden />
          <span>{status.errorMessage}</span>
          {outOfCredits ? <GetCreditsButton /> : retry}
        </div>
      ) : null}
      <div className="bl-grid" data-busy={status.refreshing ? "" : undefined}>
        {children}
      </div>
    </>
  );
}

function Message({
  icon: Icon = WarningIcon,
  tone = "neutral",
  title,
  text,
  actions,
}: {
  icon?: typeof WarningIcon;
  tone?: "neutral" | "warn" | "bad";
  title: string;
  text: string;
  actions?: ReactNode;
}) {
  return (
    <div
      className="o-msg o-msg-divider"
      role={tone === "neutral" ? undefined : "alert"}
    >
      <span
        className={
          tone === "bad"
            ? "o-ic o-bad"
            : tone === "warn"
              ? "o-ic o-warn"
              : "o-ic"
        }
      >
        <Icon aria-hidden />
      </span>
      <h3>{title}</h3>
      <p>{text}</p>
      {actions ? <div className="o-actions">{actions}</div> : null}
    </div>
  );
}

export function ResultsFooter({
  noun,
  shown,
  refreshing,
  pagination,
  onPageChange,
  onPageSizeChange,
}: {
  noun: { one: string; many: string };
  shown: number;
  refreshing: boolean;
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number | null;
    hasMore: boolean;
  };
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const { t } = useLocale();
  const { page, pageSize, totalCount, hasMore } = pagination;
  const start = (page - 1) * pageSize + 1;
  const end = start + shown - 1;
  const pageCount =
    totalCount != null
      ? Math.max(1, Math.ceil(totalCount / pageSize))
      : hasMore
        ? page + 1
        : page;
  const showSizes =
    (totalCount ?? (hasMore ? Infinity : shown)) > BACKLINKS_PAGE_SIZES[0];

  return (
    <footer className="o-res-foot">
      <span className="bl-foot-count o-tnum">
        {refreshing ? (
          <Spinner size="xs" label={t("backlinks.optic.updating")} />
        ) : null}
        {shown === 0
          ? totalCount != null
            ? `${fmtInt(totalCount)} ${plural(totalCount, noun)}`
            : ""
          : totalCount != null && totalCount > shown
            ? t("backlinks.optic.range_total_noun", {
                start: fmtInt(start),
                end: fmtInt(end),
                total: fmtInt(totalCount),
                noun: noun.many,
              })
            : totalCount == null && (hasMore || page > 1)
              ? t("backlinks.optic.range_noun_only", {
                  start: fmtInt(start),
                  end: fmtInt(end),
                  noun: noun.many,
                })
              : `${fmtInt(shown)} ${plural(shown, noun)}`}
      </span>
      <div className="o-right">
        {showSizes ? (
          <>
            <span>{t("keywords.optic.rows")}</span>
            <Seg
              size="sm"
              label={t("ui.table.rows_per_page")}
              value={pageSize}
              onChange={onPageSizeChange}
              options={BACKLINKS_PAGE_SIZES.map((size) => ({
                value: size,
                label: String(size),
              }))}
            />
          </>
        ) : null}
        <Pager page={page} pageCount={pageCount} onPage={onPageChange} />
      </div>
    </footer>
  );
}
