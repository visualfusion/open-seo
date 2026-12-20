import { cn } from "cn";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
} from "@/client/lib/i18n";
import { LOCAL_RANK_DEPTH, LocalPointStatus } from "@/shared/local-seo";

/** Where a Maps rank falls: the same three bands on the map, table and history. */
type RankBand = "top" | "mid" | "low" | "none";

export function rankBand(rank: number | null | undefined): RankBand {
  if (rank == null) return "none";
  if (rank <= 3) return "top";
  if (rank <= 10) return "mid";
  return "low";
}

export const RANK_BANDS: {
  band: RankBand;
  label?: string;
  labelKey?: string;
}[] = [
  { band: "top", label: "1–3" },
  { band: "mid", label: "4–10" },
  { band: "low", label: "11–20" },
  { band: "none", labelKey: "local_seo.not_in_top_20" },
];

export function plural(
  count: number,
  one: string,
  many = `${one}s`,
  locale: Locale = getCurrentLocale(),
) {
  return `${count.toLocaleString(locale === "de" ? "de-DE" : "en-US")} ${count === 1 ? one : many}`;
}

export function formatLocalPointLabel(
  point: {
    status: LocalPointStatus;
    rank: number | null;
    resultsCount: number | null;
  },
  t: (key: string, params?: Record<string, string | number>) => string = (
    key,
    params,
  ) => getTranslation(key, undefined, params),
) {
  if (point.status === LocalPointStatus.Pending) {
    return t("local_seo.point_pending");
  }
  if (point.status === LocalPointStatus.Failed) {
    return t("local_seo.point_results.failed_title");
  }
  if (point.rank != null) return `#${point.rank}`;
  return (point.resultsCount ?? 0) >= LOCAL_RANK_DEPTH
    ? t("local_seo.point_not_in_top_20")
    : t("local_seo.point_not_found_count", { count: point.resultsCount ?? 0 });
}

/** "Nov 30, 2:41 PM" */
export function checkTime(iso: string, locale: Locale = getCurrentLocale()) {
  return new Date(iso).toLocaleString(locale === "de" ? "de-DE" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "Nov 30" */
export function checkDay(iso: string, locale: Locale = getCurrentLocale()) {
  return new Date(iso).toLocaleDateString(locale === "de" ? "de-DE" : "en-US", {
    month: "short",
    day: "numeric",
  });
}

/** Credits are $0.001, so three decimals show the exact maximum without noise. */
export function formatLocalCost(usd: number) {
  return usd.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });
}

/** A small picture of a search grid: one dot per point. */
export function GridGlyph({
  size,
  className,
}: {
  size: number;
  className?: string;
}) {
  return (
    <span className={cn("o-ls-glyph", className)} data-size={size} aria-hidden>
      {Array.from({ length: size * size }, (_, index) => (
        <i key={index} />
      ))}
    </span>
  );
}
