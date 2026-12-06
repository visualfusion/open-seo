import { useLayoutEffect, useState, type RefObject } from "react";
import { XIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { getTranslation, useLocale } from "@/client/lib/i18n";
import {
  AI_ENGINE_LABELS,
  type AiEngine,
  type AiObservationRow,
} from "@/shared/ai-visibility";
import { EngineIcon } from "./EngineIcon";

/** What one AI model's answer did for the brand, as one mark. */
export type AnswerResult =
  | "mentioned-cited"
  | "mentioned"
  | "cited"
  | "absent"
  | "no-answer"
  | "failed"
  | "pending"
  | "none";

export function answerResult(
  row: AiObservationRow | undefined,
  domain?: string,
): AnswerResult {
  if (!row) return "none";
  if (row.status === "failed") return "failed";
  if (row.status === "pending") return "pending";
  if (row.answerStatus !== "answered") return "no-answer";
  const brand = row.brands.find((item) =>
    domain ? item.domain === domain : item.own,
  );
  if (brand?.mentioned && brand.cited) return "mentioned-cited";
  if (brand?.mentioned) return "mentioned";
  if (brand?.cited) return "cited";
  return "absent";
}

export function answerResultLabel(engine: AiEngine, result: AnswerResult) {
  switch (result) {
    case "mentioned-cited":
      return getTranslation("ai_visibility.details.mentioned_and_cited");
    case "mentioned":
      return getTranslation("ai_visibility.details.mentioned_not_cited");
    case "cited":
      return getTranslation("ai_visibility.details.cited_not_mentioned");
    case "absent":
      return getTranslation("ui.ai_visibility_ext.answer_view.not_mentioned");
    case "no-answer":
      return engine === "google_ai_overview"
        ? getTranslation("ai_visibility.details.no_overview")
        : getTranslation("ai_visibility.details.no_answer");
    case "failed":
      return getTranslation("ai_visibility.details.collection_failed");
    case "pending":
      return getTranslation("ai_visibility.details.collecting");
    case "none":
      return getTranslation("ai_visibility.details.not_collected");
  }
}

/**
 * One answer's result as a small mark: a filled dot when the brand is named,
 * a ring around it when the brand's site is also cited, an empty ring when it
 * isn't named, a dash when the model gave no answer. An answer still being
 * collected is a small quiet dot that fills in when it lands: the head's meter
 * is the run's one progress sign, so cells carry no spinners.
 */
export function ResultMark({ result }: { result: AnswerResult }) {
  if (result === "failed")
    return (
      <span className="av-mark" data-r="failed" aria-hidden>
        <XIcon />
      </span>
    );
  return <span className="av-mark" data-r={result} aria-hidden />;
}

/** The marks' key, for a table footer. */
export function ResultLegend() {
  const { t } = useLocale();
  const items: [AnswerResult, string][] = [
    ["mentioned-cited", t("ai_visibility.details.mentioned_and_cited")],
    ["mentioned", t("ui.ai_visibility_ext.answer_view.mentioned")],
    ["absent", t("ui.ai_visibility_ext.answer_view.not_mentioned")],
    ["no-answer", t("ai_visibility.details.no_answer_short")],
  ];
  return (
    <span className="av-legend">
      {items.map(([result, label]) => (
        <span key={result}>
          <ResultMark result={result} />
          {label}
        </span>
      ))}
    </span>
  );
}

export function EngineMark({
  engine,
  className,
}: {
  engine: AiEngine;
  className?: string;
}) {
  return (
    <EngineIcon
      engine={engine}
      className={cn("av-engine-ic", className)}
      aria-hidden="true"
    />
  );
}

export function EngineName({ engine }: { engine: AiEngine }) {
  return (
    <span className="av-engine">
      <EngineMark engine={engine} />
      <span>{AI_ENGINE_LABELS[engine]}</span>
    </span>
  );
}

/** 0–100, rounded, or a dash when nothing is eligible. */
export function pct(count: number, of: number) {
  return of ? Math.round((count / of) * 100) : null;
}

export function Pct({
  value,
  title,
}: {
  value: number | null;
  title?: string;
}) {
  return value == null ? (
    <span className="o-nil" title={title}>
      –
    </span>
  ) : (
    <span title={title}>{value}%</span>
  );
}

/** A change in percentage points, coloured by direction. */
export function Delta({
  change,
  short = false,
}: {
  change: number | null;
  /** Leave off the unit where a heading already names it. */
  short?: boolean;
}) {
  const { t } = useLocale();
  if (change == null) return null;
  const rounded = Math.round(change * 10) / 10;
  const dir = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const valueStr = Math.abs(rounded).toFixed(1);
  const titleKey =
    dir === "down"
      ? "ai_visibility.details.delta_down_title"
      : dir === "up"
        ? "ai_visibility.details.delta_up_title"
        : "ai_visibility.details.delta_flat_title";
  return (
    <span
      className="av-delta"
      data-dir={dir}
      title={t(titleKey, { v: valueStr })}
    >
      {dir === "up" ? "+" : dir === "down" ? "−" : "±"}
      {valueStr}
      {short ? null : <small>{t("ai_visibility.details.delta_pts")}</small>}
    </span>
  );
}

/** The element's width, kept current, so a table can drop columns it can't fit. */
export function useWidth(ref: RefObject<HTMLElement | null>, initial = 1200) {
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    resize.observe(el);
    return () => resize.disconnect();
  }, [ref]);
  return width;
}
