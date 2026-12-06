import { sort } from "remeda";
import type {
  RankTrackingDeviceResult,
  RankTrackingRow,
} from "@/types/schemas/rank-tracking";
import type { ComparePeriod } from "@/types/schemas/rank-tracking-search";
import { parseDbTimestamp } from "@/client/lib/db-timestamp";
import {
  getCurrentLocale,
  getTranslation,
  type Locale,
} from "@/client/lib/i18n";
import { MAX_KEYWORDS_PER_CONFIG } from "@/shared/rank-tracking";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";
import {
  formatLocationLabel,
  LOCATION_OPTIONS,
} from "@/shared/keyword-locations";

/*
 * Positions run the wrong way for charts and arrows: 1 is best, so a smaller
 * number is a gain. Everything that turns a position into a direction, a
 * colour or a sentence goes through here, so no view subtracts the wrong way.
 */

export type Device = "desktop" | "mobile";

export type Movement =
  | { kind: "up"; by: number }
  | { kind: "down"; by: number }
  | { kind: "same" }
  /** Ranks now, and didn't at the comparison check. */
  | { kind: "new" }
  /** Ranked at the comparison check, and dropped out of the tracked depth. */
  | { kind: "lost" }
  /** Nothing to compare: never ranked, or not checked yet. */
  | { kind: "none" };

export function movement(result: RankTrackingDeviceResult): Movement {
  const { position, previousPosition } = result;
  if (position === null && previousPosition === null) return { kind: "none" };
  if (position === null) return { kind: "lost" };
  if (previousPosition === null) return { kind: "new" };
  const by = previousPosition - position;
  if (by > 0) return { kind: "up", by };
  if (by < 0) return { kind: "down", by: -by };
  return { kind: "same" };
}

/** Bigger is a bigger gain; drops are negative. Lost and new count as the whole depth. */
function movementScore(move: Movement, depth: number) {
  switch (move.kind) {
    case "up":
      return move.by;
    case "down":
      return -move.by;
    case "new":
      return depth;
    case "lost":
      return -depth;
    default:
      return 0;
  }
}

type Bucket = "top3" | "top10" | "top20" | "beyond";

export function bucketOf(position: number | null): Bucket {
  if (position === null || position > 20) return "beyond";
  if (position <= 3) return "top3";
  if (position <= 10) return "top10";
  return "top20";
}

export const COMPARE_LABEL_KEYS: Record<ComparePeriod, string> = {
  "1d": "ranks.details.since_yesterday",
  "7d": "ranks.details.since_last_week",
  "30d": "ranks.details.since_last_month",
  "90d": "ranks.details.since_90_days",
};

type TrackerSummary = {
  total: number;
  checked: number;
  top3: number;
  top10: number;
  ranking: number;
  prevTop3: number;
  prevTop10: number;
  prevRanking: number;
  up: number;
  down: number;
  same: number;
  entered: number;
  lost: number;
  /** Rows with a change to compare at all. */
  compared: number;
};

/** The headline numbers for one device, from the rows the table shows. */
export function summarize(
  rows: RankTrackingRow[],
  device: Device,
): TrackerSummary {
  const s: TrackerSummary = {
    total: rows.length,
    checked: 0,
    top3: 0,
    top10: 0,
    ranking: 0,
    prevTop3: 0,
    prevTop10: 0,
    prevRanking: 0,
    up: 0,
    down: 0,
    same: 0,
    entered: 0,
    lost: 0,
    compared: 0,
  };
  for (const row of rows) {
    const result = row[device];
    if (!result.checkedAt) continue;
    s.checked++;
    const { position, previousPosition } = result;
    if (position !== null) {
      s.ranking++;
      if (position <= 10) s.top10++;
      if (position <= 3) s.top3++;
    }
    if (previousPosition !== null) {
      s.prevRanking++;
      if (previousPosition <= 10) s.prevTop10++;
      if (previousPosition <= 3) s.prevTop3++;
    }
    const move = movement(result);
    if (move.kind !== "none") s.compared++;
    if (move.kind === "up") s.up++;
    else if (move.kind === "down") s.down++;
    else if (move.kind === "same") s.same++;
    else if (move.kind === "new") s.entered++;
    else if (move.kind === "lost") s.lost++;
  }
  return s;
}

export type Mover = { row: RankTrackingRow; move: Movement; score: number };

/** The biggest gains and drops, largest first. */
export function biggestMoves(
  rows: RankTrackingRow[],
  device: Device,
  depth: number,
  limit: number,
): { gains: Mover[]; drops: Mover[] } {
  const movers = rows
    .map((row) => {
      const move = movement(row[device]);
      return { row, move, score: movementScore(move, depth) };
    })
    .filter((mover) => mover.score !== 0);
  const gains = sort(
    movers.filter((mover) => mover.score > 0),
    (a, b) => b.score - a.score,
  ).slice(0, limit);
  const drops = sort(
    movers.filter((mover) => mover.score < 0),
    (a, b) => a.score - b.score,
  ).slice(0, limit);
  return { gains, drops };
}

/** "Nov 30" */
export function shortDate(value: string, locale: Locale = getCurrentLocale()) {
  return parseDbTimestamp(value).toLocaleDateString(
    locale === "de" ? "de-DE" : "en-US",
    {
      month: "short",
      day: "numeric",
    },
  );
}

/** "Nov 30, 2026" */
export function longDate(
  value: string | number | Date,
  locale: Locale = getCurrentLocale(),
) {
  const date =
    typeof value === "string" ? parseDbTimestamp(value) : new Date(value);
  return date.toLocaleDateString(locale === "de" ? "de-DE" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** "+3", "−2", "0": the change in a count, with a true minus sign. */
export function signed(value: number) {
  if (value > 0) return `+${value}`;
  if (value < 0) return `−${Math.abs(value)}`;
  return "0";
}

export function deviceLabel(
  device: Device,
  locale: Locale = getCurrentLocale(),
) {
  return getTranslation(
    device === "desktop" ? "ranks.desktop" : "ranks.mobile",
    locale,
  );
}

export function formatDevicesLabel(
  devices: RankTrackingConfig["devices"],
  locale: Locale = getCurrentLocale(),
) {
  if (devices === "both") {
    return getTranslation("ranks.modals.devices_both", locale);
  }
  return getTranslation(
    devices === "desktop" ? "ranks.desktop" : "ranks.mobile",
    locale,
  );
}

export function formatScheduleLabel(
  interval: RankTrackingConfig["scheduleInterval"],
  locale: Locale = getCurrentLocale(),
) {
  if (interval === "daily")
    return getTranslation("ranks.schedule.daily", locale);
  if (interval === "weekly")
    return getTranslation("ranks.schedule.weekly", locale);
  if (interval === "monthly")
    return getTranslation("ranks.details.schedule_monthly_label", locale);
  return getTranslation("ranks.details.schedule_manual_label", locale);
}

export function formatKeywordLimitMessage(
  limit: number,
  locale: Locale = getCurrentLocale(),
): string {
  const nf = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-US");
  const proLimit = 2500;
  const reached = getTranslation("ranks.details.limit_reached", locale, {
    limit: nf.format(limit),
  });
  if (limit < proLimit) {
    return `${reached} ${getTranslation("ranks.details.limit_pro_max", locale, {
      pro: nf.format(proLimit),
      max: nf.format(MAX_KEYWORDS_PER_CONFIG),
    })}`;
  }
  if (limit < MAX_KEYWORDS_PER_CONFIG) {
    return `${reached} ${getTranslation("ranks.details.limit_max", locale, {
      max: nf.format(MAX_KEYWORDS_PER_CONFIG),
    })}`;
  }
  return reached;
}

/** "United States", or the tracked city and region: "Austin, Texas". */
export function marketLabel(config: {
  locationCode: number;
  locationName: string | null;
}) {
  if (config.locationName) return formatLocationLabel(config.locationName, 2);
  return (
    LOCATION_OPTIONS.find((option) => option.code === config.locationCode)
      ?.label ?? String(config.locationCode)
  );
}
