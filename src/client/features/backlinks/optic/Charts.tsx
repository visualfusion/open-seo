import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cssVars, fmtCompact, fmtInt } from "@/client/components/optic";
import { useLocale, type Locale } from "@/client/lib/i18n";
import type { BacklinksOverviewData } from "../backlinksPageTypes";

const monthShortEn = new Intl.DateTimeFormat("en-US", { month: "short" });
const monthLongEn = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});
const monthShortDe = new Intl.DateTimeFormat("de-DE", { month: "short" });
const monthLongDe = new Intl.DateTimeFormat("de-DE", {
  month: "short",
  year: "numeric",
});

/** History dates are calendar dates ("2026-10-31"), read as local dates. */
function toDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}
export const monthOf = (value: string, locale: Locale = "en") =>
  (locale === "de" ? monthShortDe : monthShortEn).format(toDate(value));
export const monthYearOf = (value: string, locale: Locale = "en") =>
  (locale === "de" ? monthLongDe : monthLongEn).format(toDate(value));

/** "Apr – Nov 2026" */
export function monthRange(dates: string[], locale: Locale = "en") {
  const first = dates[0];
  const last = dates.at(-1);
  if (!first || !last) return null;
  if (first === last) return monthYearOf(first, locale);
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return `${sameYear ? monthOf(first, locale) : monthYearOf(first, locale)} – ${monthYearOf(last, locale)}`;
}

/**
 * Where a chart's glass tooltip goes: above the hovered column when there is
 * room in the plot, else beside it. Never over the bar or the chart's title.
 */
function useTip(plotRef: React.RefObject<HTMLDivElement | null>) {
  const [active, setActive] = useState(-1);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const place = (index: number) => {
    setActive(index);
    const col = plotRef.current?.children.item(index);
    const plot = plotRef.current?.getBoundingClientRect();
    if (!(col instanceof HTMLElement) || !plot) return setAt(null);
    const c = col.getBoundingClientRect();
    const top = Math.min(
      ...Array.from(col.querySelectorAll<HTMLElement>("[data-bar]")).map(
        (bar) => bar.getBoundingClientRect().top,
      ),
    );
    const width = 168;
    const height = 76;
    const above = top - 12 - height;
    if (above >= plot.top - 8) {
      const x = c.left + c.width / 2 - width / 2;
      setAt({
        x: Math.max(plot.left - 12, Math.min(x, plot.right + 12 - width)),
        y: above,
      });
      return;
    }
    let x = c.right + 6;
    if (x + width > plot.right + 24) x = c.left - width - 6;
    setAt({ x, y: Math.max(plot.top, top - 12) });
  };
  const clear = () => {
    setActive(-1);
    setAt(null);
  };
  return { active, at, place, clear };
}

function Tip({
  on,
  at,
  children,
}: {
  on: boolean;
  at: { x: number; y: number } | null;
  children: ReactNode;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="o-tip o-area-backlinks bl-tip o-lens o-thick o-cast"
      data-glass="tip"
      data-on={on && at ? "" : undefined}
      aria-hidden
      style={at ? { transform: `translate(${at.x}px, ${at.y}px)` } : undefined}
    >
      {on ? children : null}
    </div>,
    document.body,
  );
}

function keyStep(
  event: React.KeyboardEvent,
  active: number,
  count: number,
  place: (index: number) => void,
) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const next = active < 0 ? (step > 0 ? 0 : count - 1) : active + step;
  place(Math.max(0, Math.min(count - 1, next)));
}

export type GrowthMetric = "referringDomains" | "backlinks" | "rank";

const GROWTH_UNIT_KEYS: Record<GrowthMetric, string> = {
  referringDomains: "backlinks.optic.growth_unit_domains",
  backlinks: "backlinks.optic.growth_unit_links",
  rank: "backlinks.optic.of_100",
};

/** A total at the end of each month, as bars with the value over each. */
export function GrowthChart({
  trends,
  metric,
  label,
}: {
  trends: BacklinksOverviewData["trends"];
  metric: GrowthMetric;
  label: string;
}) {
  const { locale, t } = useLocale();
  const plotRef = useRef<HTMLDivElement>(null);
  const { active, at, place, clear } = useTip(plotRef);
  const points = trends.slice(-12).map((entry) => ({
    date: entry.date,
    value: entry[metric] ?? 0,
  }));
  if (points.length === 0) {
    return (
      <div className="o-chart-empty bl-chart-empty">
        {t("backlinks.optic.no_history_chart")}
      </div>
    );
  }
  // Authority is a 0–100 score, so its bars use the whole scale.
  const max =
    metric === "rank" ? 100 : Math.max(1, ...points.map((p) => p.value));
  const point = active >= 0 ? points[active] : undefined;
  const previous = active > 0 ? points[active - 1] : undefined;
  const change = point && previous ? point.value - previous.value : null;
  const last = points.at(-1);

  return (
    <div
      className="o-chart"
      data-metric={metric}
      tabIndex={0}
      role="img"
      aria-label={t("backlinks.optic.growth_chart_aria", {
        label,
        start: monthYearOf(points[0].date, locale),
        end: last ? monthYearOf(last.date, locale) : "",
        now: fmtInt(last?.value),
      })}
      onKeyDown={(event) => keyStep(event, active, points.length, place)}
      onBlur={clear}
      onMouseLeave={clear}
    >
      <div ref={plotRef} className="o-plot">
        {points.map((p, index) => (
          <div
            key={p.date}
            className={index === active ? "o-col o-on" : "o-col"}
            onMouseEnter={() => place(index)}
          >
            <span className="o-val">
              {metric === "rank" ? p.value : fmtCompact(p.value)}
            </span>
            <span
              className="o-bar"
              data-bar
              style={{ height: `${(p.value / max) * 82}%` }}
            />
          </div>
        ))}
      </div>
      <div className="o-xaxis" aria-hidden>
        {points.map((p, index) => (
          <span key={p.date} className={index === active ? "o-on" : undefined}>
            {monthOf(p.date, locale)}
          </span>
        ))}
      </div>
      <Tip on={Boolean(point)} at={at}>
        {point ? (
          <>
            <span className="o-t-m">
              {t("backlinks.optic.end_of_month", {
                monthYear: monthYearOf(point.date, locale),
              })}
            </span>
            <span className="o-t-v">
              {fmtInt(point.value)}
              <small>{t(GROWTH_UNIT_KEYS[metric])}</small>
            </span>
            <span className="o-t-d">
              {change == null
                ? t("keywords.optic.first_month_shown")
                : change === 0
                  ? t("keywords.optic.same_as", {
                      month: monthOf(previous?.date ?? "", locale),
                    })
                  : t("backlinks.optic.diff_vs_month", {
                      sign: change > 0 ? "+" : "−",
                      diff: fmtInt(Math.abs(change)),
                      month: monthOf(previous?.date ?? "", locale),
                    })}
            </span>
          </>
        ) : null}
      </Tip>
    </div>
  );
}

export type ChangeGrain = "links" | "domains";

/**
 * Won and lost each month on one shared scale: won above the line, lost
 * below it. The line sits where the two largest months meet, so no space is
 * spent on a side that never gets tall.
 */
export function NewLostChart({
  rows,
  grain,
}: {
  rows: BacklinksOverviewData["newLostTrends"];
  grain: ChangeGrain;
}) {
  const { locale, t } = useLocale();
  const plotRef = useRef<HTMLDivElement>(null);
  const { active, at, place, clear } = useTip(plotRef);
  const points = rows.slice(-12).map((entry) => ({
    date: entry.date,
    won:
      (grain === "links" ? entry.newBacklinks : entry.newReferringDomains) ?? 0,
    lost:
      (grain === "links" ? entry.lostBacklinks : entry.lostReferringDomains) ??
      0,
  }));
  if (points.length === 0) {
    return (
      <div className="o-chart-empty bl-chart-empty">
        {t("backlinks.optic.no_history_chart")}
      </div>
    );
  }
  const maxWon = Math.max(0, ...points.map((p) => p.won));
  const maxLost = Math.max(0, ...points.map((p) => p.lost));
  const total = Math.max(1, maxWon + maxLost);
  // Keep a sliver on each side, so a side with no bars still reads as zero.
  const wonShare = Math.min(0.9, Math.max(0.1, maxWon / total));
  const noun =
    grain === "links"
      ? t("backlinks.optic.noun_link_many")
      : t("backlinks.optic.noun_domain_many");
  const point = active >= 0 ? points[active] : undefined;

  return (
    <div
      className="o-chart bl-nl"
      tabIndex={0}
      role="img"
      aria-label={t("backlinks.optic.new_lost_chart_aria", {
        noun,
        start: monthYearOf(points[0].date, locale),
        end: monthYearOf(points.at(-1)?.date ?? points[0].date, locale),
      })}
      onKeyDown={(event) => keyStep(event, active, points.length, place)}
      onBlur={clear}
      onMouseLeave={clear}
      style={cssVars({ "--won": `${wonShare * 100}%` })}
    >
      <div ref={plotRef} className="o-plot bl-nl-plot">
        {points.map((p, index) => (
          <div
            key={p.date}
            className={index === active ? "bl-nl-col o-on" : "bl-nl-col"}
            onMouseEnter={() => place(index)}
          >
            <span className="bl-nl-up">
              <i
                data-bar
                className="bl-won"
                style={{ height: `${(p.won / total / wonShare) * 100}%` }}
              />
            </span>
            <span className="bl-nl-down">
              <i
                data-bar
                className="bl-lost"
                style={{
                  height: `${(p.lost / total / (1 - wonShare)) * 100}%`,
                }}
              />
            </span>
          </div>
        ))}
      </div>
      <div className="o-xaxis" aria-hidden>
        {points.map((p, index) => (
          <span key={p.date} className={index === active ? "o-on" : undefined}>
            {monthOf(p.date, locale)}
          </span>
        ))}
      </div>
      <Tip on={Boolean(point)} at={at}>
        {point ? (
          <>
            <span className="o-t-m">{monthYearOf(point.date, locale)}</span>
            <span className="o-t-v bl-t-won">
              +{fmtInt(point.won)}
              <small>{t("backlinks.optic.won")}</small>
            </span>
            <span className="o-t-v bl-t-lost">
              −{fmtInt(point.lost)}
              <small>{t("backlinks.optic.lost_label")}</small>
            </span>
          </>
        ) : null}
      </Tip>
    </div>
  );
}
