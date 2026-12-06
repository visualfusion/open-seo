import { shortDate } from "./positions";
import type { ComponentType, ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, SparkleIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { useLocale } from "@/client/lib/i18n";
import { isGoogleRedirect } from "@/shared/google-serp-url";
import type { RankTrackingDeviceResult } from "@/types/schemas/rank-tracking";
import {
  FEATURE_SHORT_LABELS,
  FEATURE_TOOLTIPS,
  toFullUrl,
  toPath,
} from "../RankTrackingTableParts";
import { bucketOf, movement, type Movement } from "./positions";

/**
 * A position as the table shows it. Three kinds of "no number" stay apart:
 * not checked yet, checked and beyond the tracked depth, and a number.
 */
export function PositionValue({
  result,
  depth,
}: {
  result: RankTrackingDeviceResult;
  depth: number;
}) {
  const { locale, t } = useLocale();
  if (!result.checkedAt) {
    return (
      <span
        className="rt-pos-note"
        title={t("ranks.details.waiting_first_check")}
      >
        {t("ranks.overview.not_checked")}
      </span>
    );
  }
  if (result.position === null) {
    return (
      <span
        className="rt-pos-note"
        title={t("ranks.details.not_in_google_top_on", {
          depth,
          date: shortDate(result.checkedAt, locale),
        })}
      >
        {t("ranks.details.not_in_top_depth", { depth })}
      </span>
    );
  }
  return (
    <span
      className="rt-pos"
      data-bucket={bucketOf(result.position)}
      title={t("ranks.details.position_on_date", {
        position: result.position,
        date: shortDate(result.checkedAt, locale),
      })}
    >
      <i aria-hidden />
      {result.position}
    </span>
  );
}

function changeTitle(
  move: Movement,
  previous: number | null,
  since: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string | undefined {
  switch (move.kind) {
    case "up":
      return t("ranks.details.change_up_title", {
        by: move.by,
        previous: previous ?? "",
        since,
      });
    case "down":
      return t("ranks.details.change_down_title", {
        by: move.by,
        previous: previous ?? "",
        since,
      });
    case "same":
      return t("ranks.details.no_change_since", { since });
    case "new":
      return t("ranks.details.change_new_title", { since });
    case "lost":
      return t("ranks.details.change_lost_title", {
        previous: previous ?? "",
        since,
      });
    default:
      return undefined;
  }
}

/** The change since the comparison check. Up is a smaller number. */
export function ChangeValue({
  result,
  since,
}: {
  result: RankTrackingDeviceResult;
  /** "last week", "yesterday": read as "since last week". */
  since: string;
}) {
  const { t } = useLocale();
  const move = movement(result);
  return (
    <MoveBadge
      move={move}
      title={changeTitle(move, result.previousPosition, since, t)}
    />
  );
}

export function MoveBadge({ move, title }: { move: Movement; title?: string }) {
  const { t } = useLocale();
  switch (move.kind) {
    case "up":
      return (
        <span className="rt-move" data-dir="up" title={title}>
          <ArrowUpIcon aria-hidden />
          {move.by}
          <span className="o-sr">{t("ranks.details.sr_up")}</span>
        </span>
      );
    case "down":
      return (
        <span className="rt-move" data-dir="down" title={title}>
          <ArrowDownIcon aria-hidden />
          {move.by}
          <span className="o-sr">{t("ranks.details.sr_down")}</span>
        </span>
      );
    case "same":
      return (
        <span className="rt-move" data-dir="same" title={title}>
          –<span className="o-sr">{t("ranks.details.sr_no_change")}</span>
        </span>
      );
    case "new":
      return (
        <span className="rt-move rt-word" data-dir="up" title={title}>
          {t("ranks.details.badge_new")}
        </span>
      );
    case "lost":
      return (
        <span className="rt-move rt-word" data-dir="down" title={title}>
          {t("ranks.details.badge_lost")}
        </span>
      );
    default:
      return null;
  }
}

/** The ranking page as a path on the tracked domain. */
export function RankingUrl({
  url,
  domain,
}: {
  url: string | null;
  domain: string;
}) {
  const { t } = useLocale();
  if (!url) return <span className="o-nil">–</span>;
  const href = toFullUrl(url, domain);
  // Until a run resolves them, Google's goto links have no useful path to show.
  const hidden = isGoogleRedirect(url);
  return (
    <a
      className="rt-url"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={hidden ? t("ranks.details.google_hid_address") : url}
      onClick={(event) => event.stopPropagation()}
    >
      {hidden ? t("ranks.details.view_page") : toPath(url)}
    </a>
  );
}

export function SerpTags({ features }: { features: string[] }) {
  const { t } = useLocale();
  const notable = features.filter((feature) => feature in FEATURE_SHORT_LABELS);
  if (notable.length === 0) return null;
  return (
    <span className="rt-serp">
      {notable.map((feature) => (
        <span
          key={feature}
          className="rt-serp-tag"
          title={t(FEATURE_TOOLTIPS[feature] ?? feature)}
        >
          {feature === "ai_overview" ? <SparkleIcon aria-hidden /> : null}
          {t(FEATURE_SHORT_LABELS[feature])}
        </span>
      ))}
    </span>
  );
}

/**
 * A page-level message in a strip of glass: what happened, in one or two
 * sentences, and at most one action. Info for news, warn for something that
 * needs attention, bad for a failure.
 */
export function Notice({
  tone = "info",
  icon: Icon,
  title,
  children,
  action,
}: {
  tone?: "info" | "warn" | "bad";
  icon: ComponentType<{ "aria-hidden"?: boolean }>;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      className={cn("rt-notice o-panel o-thick o-cast")}
      data-tone={tone}
      role={tone === "bad" ? "alert" : "status"}
    >
      <span className="rt-notice-ic">
        <Icon aria-hidden />
      </span>
      <p>
        <b>{title}</b>
        {children ? <> {children}</> : null}
      </p>
      {action ? <div className="rt-notice-act">{action}</div> : null}
    </div>
  );
}

export function ExternalTextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      className="rt-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export const WHAT_CHANGED_URL =
  "https://openseo.so/blogs/state-of-rank-tracking-november-2026";
